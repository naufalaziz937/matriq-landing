<script setup>
const { api, busy, error, notice } = useCommunity('/admin/duplicates')
const page = ref(0),
  filter = ref(''),
  rows = ref([]),
  selected = ref([]),
  pending = ref(0)
const labels = { keep: 'Pertahankan keduanya', different: 'Bukan duplikat', ignore: 'Abaikan' }
async function load(n = 0, op = 'list', args = {}) {
  const d = await api(op, { ...args, page: n, filter: filter.value })
  if (d) {
    rows.value = d.rows
    pending.value = d.pending
    selected.value = []
    page.value = n
    if (op !== 'list') notice.value = op === 'audit' ? 'Audit dimulai.' : 'Keputusan tersimpan.'
  }
}
function mark(decision, ids, index) {
  if (decision === 'archive' && !confirm('Arsipkan soal ini? Soal akan keluar dari konten aktif.')) return
  load(page.value, 'review', { decision, ids, index })
}
function parts(text, other) {
  const words = new Set(other.toLowerCase().match(/[\p{L}\p{N}]+/gu))
  return text.split(/([\p{L}\p{N}]+)/gu).map((s) => ({ s, highlight: words.has(s.toLowerCase()) }))
}
onMounted(() => load())
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Soal duplikat</h1>
      <button :disabled="busy || pending > 0" @click="load(0, 'audit')">Audit semua soal</button>
    </div>
    <p>
      Soal baru, perubahan dan impor Excel diperiksa otomatis. Tinjau konteks dan pilihan sebelum
      mengarsipkan.
    </p>
    <div class="line between">
      <select v-app-select v-model="filter" aria-label="Keputusan" class="!w-auto" @change="load()">
        <option value="">Perlu ditinjau</option>
        <option v-for="(s, k) in labels" :value="k">{{ s }}</option>
      </select>
      <button @click="load(page)">Perbarui · {{ pending }} sumber dalam antrean</button>
    </div>
    <CommunityState
      :busy="busy" :ready="!!rows.length"
      :notice="notice"
      :error="error"
      :empty="rows.length ? '' : 'Belum ada pasangan di daftar ini.'"
      @retry="load(page)"
    />
    <div v-if="selected.length" class="line">
      <strong>{{ selected.length }} dipilih</strong
      ><button v-for="(s, k) in labels" :disabled="busy" @click="mark(k, selected)">{{ s }}</button>
    </div>
    <article v-for="row in rows" :key="row.id" class="sheet stack">
      <label class="line"
        ><input v-if="!filter" v-model="selected" type="checkbox" :value="row.id" /><strong
          >{{ row.similarity }}% mirip</strong
        ></label
      >
      <div class="split">
        <section v-for="(item, i) in [row.original, row.suspect]" :key="item.id" class="stack">
          <h2>
            {{ item.kind === 'bank' ? 'Bank Soal' : 'Quiz Kilat' }} #{{ item.source }}
            {{ item.kind === 'quiz' ? '· ' + (item.pos + 1) : '' }}
          </h2>
          <small>{{ item.detail.subject }} · {{ item.detail.category }} {{ item.detail.title }}</small>
          <p class="whitespace-pre-wrap">
            <template v-for="part in parts(item.detail.q, (i ? row.original : row.suspect).detail.q)"
              ><mark v-if="part.highlight">{{ part.s }}</mark
              ><template v-else>{{ part.s }}</template></template
            >
          </p>
          <img
            v-if="item.detail.media"
            :src="item.detail.media"
            class="max-h-40"
            loading="lazy"
            alt="Gambar soal"
          />
          <ol class="list-decimal pl-5">
            <li v-for="o in item.detail.options">
              {{ typeof o === 'string' ? o : o.text || o.format
              }}<img
                v-if="o.image_url"
                :src="o.image_url"
                alt="Gambar opsi"
                class="max-h-32"
                loading="lazy"
              />
            </li>
          </ol>
          <div class="line">
            <NuxtLink
              :to="
                item.kind === 'bank'
                  ? '/question-bank/' + item.source + '?edit=1'
                  : '/quiz?edit=' + item.source
              "
              >Edit</NuxtLink
            ><button
              v-if="!filter"
              class="danger"
              :disabled="busy"
              @click="mark('archive', [row.id], item.id)"
            >
              Arsipkan soal
            </button>
          </div>
        </section>
      </div>
      <div v-if="!filter" class="line">
        <button v-for="(s, k) in labels" :disabled="busy" @click="mark(k, [row.id])">{{ s }}</button>
      </div>
    </article>
    <CommunityPager :page="page" :count="rows.length" @change="load" />
  </div>
</template>
