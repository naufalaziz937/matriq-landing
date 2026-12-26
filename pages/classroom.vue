<script setup>
definePageMeta({ key: (r) => r.fullPath })
const route = useRoute(),
  room = Number(route.query.id) || 0
const uploading = ref(false)
const { api, error, notice, copy, role, busy } = useCommunity('/classroom')
const tutor = computed(() => role.value === 3),
  info = ref(),
  page = ref(0),
  rows = ref([]),
  editor = ref(),
  code = ref(route.query.join || '')
const tab = ref(route.query.tab === 'feedback' ? 'feedback' : 'tasks'),
  filter = ref(''),
  search = ref(''),
  assigning = ref(false),
  attempt = ref()
const tabs = computed(() =>
  tutor.value
    ? {
        tasks: 'Tugas',
        members: 'Siswa',
        feedback: 'Feedback',
        report: 'Perkembangan',
        manage: 'Kelola kelas',
      }
    : { tasks: 'Tugas', feedback: 'Feedback' },
)
const feedback = ref({ student: 0, task: 0, kind: '', source: 0, message: '', material: '' })
let serial = 0,
  timer
const paging = ref(false)
async function load(n = 0) {
  paging.value = n !== page.value
  const id = ++serial
  if (room && !info.value) {
    info.value = await api('info', { class: room })
    if (!info.value) return
  }
  if (room && ['report', 'manage'].includes(tab.value)) return
  const d = await api(room ? tab.value : 'classes', {
    class: room,
    page: n,
    filter: filter.value,
    search: search.value,
  })
  if (d && id === serial) {
    rows.value = d
    page.value = n
  }
}
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => load(), 350)
})
onBeforeUnmount(() => clearTimeout(timer))
onMounted(() => load())
function change(k) {
  tab.value = k
  rows.value = []
  page.value = 0
  assigning.value = false
  editor.value = null
  notice.value = ''
  error.value = ''
  load()
}
async function doAction(op, body = {}) {
  if (busy.value) return
  if (
    ['remove', 'delete', 'rotate', 'disable'].includes(op) &&
    !confirm(
      {
        remove: 'Keluarkan siswa ini?',
        delete: 'Hapus kelas berikut seluruh tugas, hasil dan feedback secara permanen?',
        rotate: 'Ganti kode? Tautan lama akan kedaluwarsa.',
        disable: 'Nonaktifkan tautan kelas?',
      }[op],
    )
  )
    return
  const d = await api(op, { ...body, class: room })
  if (!d) return
  editor.value = null
  if (op === 'create' || (op === 'join' && d.approved)) return navigateTo('/classroom?id=' + d.id)
  if (op === 'delete') return navigateTo('/classroom')
  if (op === 'join') code.value = ''
  if (op === 'send') {
    feedback.value.message = ''
    feedback.value.material = ''
  }
  notice.value =
    op === 'join'
      ? 'Permintaan bergabung dikirim.'
      : op === 'send'
        ? 'Feedback terkirim.'
        : 'Perubahan disimpan.'
  if (room) info.value = await api('info', { class: room })
  await load()
}
async function start(task, id) {
  const d = await api(id ? 'result' : 'start', { class: room, task: task.id, attempt: id })
  if (d) attempt.value = { task, data: d }
}
function inviteLink() {
  return '/classroom?join=' + info.value.invite
}
async function share() {
  if (!navigator.share) return copy(inviteLink())
  try {
    await navigator.share({ title: info.value.name, url: location.origin + inviteLink() })
  } catch (e) {
    if (e.name !== 'AbortError') await copy(inviteLink())
  }
}
</script>
<template>
  <div class="mq stack">
    <NuxtLink v-if="room && !attempt" to="/classroom">← Semua kelas</NuxtLink>
    <div class="line between">
      <h1>{{ info?.name || 'Kelas' }}</h1>
      <button v-if="tutor && !room && !editor" class="primary" @click="editor = {}">Buat kelas</button>
      <span v-if="info?.archived">Diarsipkan</span>
    </div>
    <CommunityState v-if="room || editor" :busy="busy" :ready="!!rows.length" :paging="paging" :shape="room ? 'list' : 'cards'" :error="error" :notice="notice" @retry="load(page)" />
    <form v-if="editor" class="sheet stack" @submit.prevent="doAction(room ? 'edit' : 'create', editor)">
      <label class="field">Nama kelas<input v-model.trim="editor.name" required maxlength="100" /></label>
      <label class="field">Deskripsi<textarea v-model="editor.description" maxlength="1500" /></label>
      <CommunityImage v-model="editor.image" v-model:uploading="uploading" label="Gambar kelas" />
      <label><MatriqSwitch v-model="editor.approval" /> Tutor menyetujui setiap siswa baru</label>
      <div class="line">
        <button class="primary" :disabled="busy || uploading">Simpan kelas</button
        ><button type="button" @click="editor = null">Batal</button>
      </div>
    </form>
    <template v-else-if="!room">
      <form
        v-if="!tutor"
        class="sheet fields"
        @submit.prevent="doAction('join', { code: code.split('join=').pop().trim() })"
      >
        <label class="field"
          >Kode atau tautan undangan<input
            v-model.trim="code"
            required
            placeholder="Masukkan kode dari tutor"
        /></label>
        <div><button class="primary" :disabled="busy">Gabung kelas</button></div>
      </form>
      <CommunityState :busy="busy" :ready="!!rows.length" :paging="paging" shape="cards" :error="error" :notice="notice" @retry="load(page)" />
      <section v-if="!busy || rows.length" class="sheet">
        <p v-if="!busy && !rows.length">
          Belum ada kelas.
          {{ tutor ? 'Buat kelas untuk mengundang siswa.' : 'Minta kode undangan kepada tutor.' }}
        </p>
        <article v-for="c in rows" :key="c.id" class="line between row">
          <div class="line">
            <img
              v-if="c.image"
              :src="c.image"
              alt=""
              class="h-20 w-28 rounded-xl object-cover"
              loading="lazy"
            />
            <div>
              <h2>{{ c.name }}</h2>
              <small>{{ c.teacher }} {{ c.archived ? '· Diarsipkan' : '' }}</small>
            </div>
          </div>
          <NuxtLink v-if="c.approved" class="btn" :to="'/classroom?id=' + c.id">Buka kelas</NuxtLink
          ><span v-else>Menunggu persetujuan</span>
        </article>
      </section>
    </template>
    <LazyClassAttempt
      v-else-if="attempt"
      v-bind="attempt"
      :room="room"
      @close="() => { attempt = null; load(page) }"
    />
    <template v-else-if="info">
      <img v-if="info.image" :src="info.image" class="art" alt="" />
      <p v-if="info.description" class="whitespace-pre-line">{{ info.description }}</p>
      <nav class="tabs">
        <button v-for="(label, k) in tabs" :key="k" :aria-pressed="tab === k" @click="change(k)">
          {{ label }}
        </button>
      </nav>
      <section v-if="tab === 'manage'" class="sheet stack">
        <h2>Undangan</h2>
        <div v-if="!info.archived" class="line">
          <template v-if="info.invite"
            ><code class="text-lg font-bold">{{ info.invite }}</code
            ><button @click="copy(inviteLink())">Salin tautan</button><button @click="share">Bagikan</button>
            <button @click="doAction('disable')">Nonaktifkan</button></template
          >
          <button @click="doAction('rotate')">{{ info.invite ? 'Ganti kode' : 'Aktifkan kode' }}</button>
        </div>
        <div class="line">
          <button @click="editor = { ...info }">Edit kelas</button
          ><button @click="doAction('archive')">{{ info.archived ? 'Pulihkan' : 'Arsipkan' }}</button
          ><button class="danger" @click="doAction('delete')">Hapus kelas</button>
        </div>
      </section>
      <section v-if="tab === 'members'" class="sheet stack">
        <div class="fields">
          <label class="field">Cari siswa<input v-model="search" type="search" /></label>
          <label class="field"
            >Keanggotaan<select v-app-select v-model="filter" @change="load()">
              <option value="">Semua</option>
              <option value="approved">Aktif</option>
              <option value="pending">Menunggu</option>
            </select></label
          >
        </div>
        <div v-for="p in rows" :key="p.uid" class="row line between">
          <div>
            <MatriqAvatar :src="p.photo" :name="p.name" class="mr-2"/><strong>{{ p.name }}</strong>
            <p>{{ p.approved ? 'Aktif' : 'Menunggu' }} · {{ communityDate(p.joined) }}</p>
          </div>
          <div class="line" v-if="!info.archived">
            <button v-if="!p.approved" class="primary" @click="doAction('approve', { student: p.uid })">
              Setujui
            </button>
            <button
              v-else
              @click="() => { feedback.student = p.uid; feedback.task = 0; change('feedback') }"
            >
              Beri feedback
            </button>
            <button class="danger" @click="doAction('remove', { student: p.uid })">
              {{ p.approved ? 'Keluarkan' : 'Tolak' }}
            </button>
          </div>
        </div>
      </section>
      <template v-if="tab === 'tasks'">
        <div v-if="tutor && !info.archived" class="line">
          <button :class="{ primary: !assigning }" @click="assigning = !assigning">
            {{ assigning ? 'Batal' : 'Buat tugas' }}
          </button>
        </div>
        <LazyClassAssignment
          v-if="assigning"
          :room="room"
          @saved="() => { assigning = false; notice = 'Tugas disimpan.'; load() }"
        />
        <section v-else-if="rows.length" class="sheet">
          <article v-for="t in rows" :key="t.id" class="row stack">
            <div class="line between">
              <h2>{{ t.title }}</h2>
              <strong>{{ t.publication }}{{ tutor ? '' : ' · ' + t.status }}</strong>
            </div>
            <p v-if="t.instructions" class="whitespace-pre-wrap">{{ t.instructions }}</p>
            <p>
              {{ t.count }} soal · {{ t.minutes }} menit · {{ t.tries }} kesempatan · Target {{ t.target }}%
            </p>
            <p class="muted">
              {{ t.publish_at ? 'Terbit ' + communityDate(t.publish_at) + ' · ' : '' }}Tenggat
              {{ communityDate(t.deadline) }} {{ t.late ? '· Boleh terlambat' : '' }}
            </p>
            <div class="line">
              <button
                v-if="tutor && t.publication !== 'Aktif' && !info.archived"
                @click="doAction('publish', { task: t.id })"
              >
                Terbitkan sekarang
              </button>
              <button
                v-if="
                  !tutor &&
                  !info.archived &&
                  !t.closed &&
                  (t.attempts.length < t.tries || t.status === 'Sedang dikerjakan')
                "
                class="primary"
                :disabled="busy"
                @click="start(t)"
              >
                {{
                  t.status === 'Sedang dikerjakan'
                    ? 'Lanjutkan'
                    : t.attempts.length
                      ? 'Coba lagi'
                      : 'Mulai tugas'
                }}
              </button>
              <template v-for="x in t.attempts"
                ><button v-if="x.finished" @click="start(t, x.id)">
                  Hasil {{ x.score }}% · {{ communityDate(x.finished) }}
                </button></template
              >
            </div>
          </article>
        </section></template
      >
      <template v-if="tab === 'feedback'">
        <form v-if="tutor && !info.archived" class="sheet stack" @submit.prevent="doAction('send', feedback)">
          <h2>Feedback pribadi</h2>
          <div class="split">
            <ClassPicker v-model="feedback.student" :room="room" kind="members" label="Siswa" /><ClassPicker
              v-model="feedback.task"
              :room="room"
              kind="tasks"
              label="Hasil tugas"
              optional
            />
          </div>
          <label class="field">Catatan<textarea v-model.trim="feedback.message" required /></label>
          <label class="field">Materi yang disarankan<input v-model="feedback.material" /></label>
          <label class="field"
            >Rekomendasi<select v-app-select v-model="feedback.kind" @change="feedback.source = 0">
              <option value="">Tanpa paket</option>
              <option value="category">Latihan</option>
              <option value="quiz">Quiz Kilat</option>
            </select></label
          >
          <ClassPicker
            v-if="feedback.kind"
            :key="feedback.kind"
            v-model="feedback.source"
            :room="room"
            :kind="feedback.kind"
            label="Paket"
          />
          <div>
            <button
              class="primary"
              :disabled="busy || !feedback.student || (!!feedback.kind && !feedback.source)"
            >
              Kirim feedback
            </button>
          </div>
        </form>
        <section v-if="rows.length" class="sheet">
          <h2>Riwayat feedback</h2>
          <article v-for="f in rows" :key="f.id" class="row stack">
            <strong>{{ f.name }} · {{ f.title || 'Umum' }}</strong
            ><small>{{ communityDate(f.created) }}</small>
            <p class="whitespace-pre-wrap">{{ f.message }}</p>
            <p v-if="f.material">Materi · {{ f.material }}</p>
            <template v-if="f.recommendation"
              ><strong v-if="tutor">{{ f.recommendation.title }}</strong
              ><NuxtLink
                v-else
                :to="
                  f.recommendation.kind === 'quiz'
                    ? '/quiz?pack=' + f.recommendation.id
                    : {
                        path: '/practice/configure/' + f.recommendation.subject,
                        query: { topic: f.recommendation.title },
                      }
                "
                >{{ f.recommendation.title }}</NuxtLink
              ></template
            >
          </article>
        </section>
      </template>
      <LazyClassReport
        v-if="tab === 'report'"
        :room="room"
        @feedback="
          (s, t) => {
            feedback.student = s
            feedback.task = t
            change('feedback')
          }
        "
      />
      <p
        v-if="!busy && !rows.length && !assigning && ['tasks', 'feedback', 'members'].includes(tab)"
        class="muted"
      >
        Belum ada {{ tabs[tab].toLowerCase() }} untuk ditampilkan.
      </p>
    </template>
    <CommunityPager
      v-if="!attempt && !editor && !assigning"
      :page="page"
      :count="rows.length"
      @change="load"
    />
  </div>
</template>
