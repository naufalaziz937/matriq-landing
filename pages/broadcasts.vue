<script setup>
const { api, busy, error, notice } = useCommunity('/admin/broadcasts')
const rows = ref([]),
  page = ref(0),
  form = ref(),
  targets = ref([]),
  search = ref(''),
  targetPage = ref(0)
async function load(n = 0) {
  const d = await api('list', { page: n })
  if (d) {
    rows.value = d
    page.value = n
  }
}
function edit(row) {
  form.value = row
    ? {
        ...row,
        mode: row.scheduled ? 'schedule' : 'draft',
        scheduled: row.scheduled ? local(row.scheduled) : '',
      }
    : {
        nonce: crypto.randomUUID(),
        audience: 'all',
        category: 'Announcement',
        priority: 'Normal',
        icon: 'Bell',
        mode: 'draft',
      }
  search.value = ''
  targets.value = []
  notice.value = ''
  if (['class', 'user'].includes(form.value.audience)) lookup()
}
function local(s) {
  const d = new Date(s)
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
async function lookup(n = 0) {
  targetPage.value = n
  targets.value =
    (await api('targets', { audience: form.value.audience, search: search.value, page: n })) || []
}
async function save() {
  const f = form.value
  if (f.mode === 'now' && !confirm('Kirim ke penerima yang dipilih sekarang?')) return
  const d = await api('save', {
    ...f,
    scheduled: f.mode === 'schedule' ? new Date(f.scheduled).toISOString() : '',
  })
  if (d) {
    rows.value = d
    page.value = 0
    form.value = null
    notice.value = f.mode === 'draft' ? 'Draft disimpan.' : 'Pesan masuk antrean pengiriman.'
  }
}
onMounted(() => load())
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Kirim notifikasi</h1>
      <button v-if="!form" class="primary" @click="edit()">Tulis pesan</button>
    </div>
    <CommunityState :ready="!!rows.length || !!form" :busy="busy" :error="error" :notice="notice" @retry="load(page)" />
    <form v-if="form" class="sheet stack" @submit.prevent="save">
      <label class="field">Judul<input v-model.trim="form.title" required maxlength="150" /></label>
      <label class="field">Pesan<textarea v-model.trim="form.message" required maxlength="5000" /></label>
      <div class="fields">
        <label class="field"
          >Kategori<select v-app-select v-model="form.category">
            <option v-for="c in communityCategories">{{ c }}</option>
          </select></label
        >
        <label class="field"
          >Prioritas<select v-app-select v-model="form.priority">
            <option>Normal</option>
            <option>Penting</option>
            <option>Segera</option>
          </select></label
        >
        <label class="field"
          >Ikon<select v-app-select v-model="form.icon">
            <option value="Bell">Lonceng</option>
            <option value="BookOpen">Buku</option>
            <option value="Trophy">Piala</option>
            <option value="Info">Informasi</option>
          </select></label
        >
        <label class="field"
          >Tautan internal<input v-model.trim="form.link" placeholder="/dashboard" maxlength="255"
        /></label>
        <label class="field"
          >Penerima<select v-app-select
            v-model="form.audience"
            @change="() => { form.target = null; search = ''; if (['class','user'].includes(form.audience)) lookup() }"
          >
            <option value="all">Semua pengguna</option>
            <option value="user">Pengguna</option>
            <option value="class">Kelas</option>
            <option value="role">Peran</option>
          </select></label
        >
        <label v-if="form.audience === 'role'" class="field"
          >Peran<select v-app-select v-model.number="form.target" required>
            <option value="1">Admin</option>
            <option value="2">Siswa</option>
            <option value="3">Tutor</option>
          </select></label
        >
      </div>
      <template v-if="['class', 'user'].includes(form.audience)">
        <div class="fields">
          <label class="field"
            >Cari username atau nama kelas<input
              v-model.trim="search"
              @keydown.enter.prevent="lookup()" /></label
          ><button type="button" @click="lookup()">Cari</button>
        </div>
        <select v-app-select v-model="form.target" aria-label="Pilih penerima" required>
          <option v-if="form.target && !targets.some((t) => t.id === form.target)" :value="form.target">
            Penerima #{{ form.target }}
          </option>
          <option v-for="t in targets" :value="t.id">{{ t.label }}</option>
        </select>
        <CommunityPager :page="targetPage" :count="targets.length" @change="lookup" />
      </template>
      <div class="fields">
        <label class="field"
          >Pengiriman<select v-app-select v-model="form.mode">
            <option value="draft">Draft</option>
            <option value="now">Sekarang</option>
            <option value="schedule">Terjadwal</option>
          </select></label
        >
        <label v-if="form.mode === 'schedule'" class="field"
          >Waktu lokal<input v-model="form.scheduled" type="datetime-local" required
        /></label>
      </div>
      <div class="line">
        <button class="primary" :disabled="busy">{{ form.mode === 'now' ? 'Kirim' : 'Simpan' }}</button
        ><button type="button" @click="form = null">Batal</button>
      </div>
    </form>
    <section v-else class="sheet">
      <div class="line between">
        <h2>Pesan dan statistik</h2>
        <button @click="load(page)">Perbarui</button>
      </div>
      <p v-if="!busy && !rows.length">Belum ada pesan.</p>
      <article v-for="n in rows" :key="n.id" class="line between row">
        <div>
          <strong>{{ n.title }}</strong>
          <p>
            {{
              n.sent
                ? 'Terkirim ' + communityDate(n.sent)
                : n.scheduled
                  ? 'Terjadwal ' + communityDate(n.scheduled)
                  : 'Draft'
            }}
          </p>
          <small>{{ n.delivered }} terkirim · {{ n.reads }} dibaca</small>
        </div>
        <button v-if="n.mine && !n.sent" @click="edit(n)">Edit</button>
      </article>
      <CommunityPager :page="page" :count="rows.length" @change="load" />
    </section>
  </div>
</template>
