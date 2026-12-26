<script setup>
const props = defineProps({ room: Number })
defineEmits(['feedback'])
const { api, busy, error, notice } = useCommunity('/classroom')
const data = ref(),
  page = ref(0),
  filters = reactive({ student: 0, task: 0 }),
  applied = ref({})
function date(s, next = false) {
  if (!s) return
  const d = new Date(s + 'T00:00:00')
  if (next) d.setDate(d.getDate() + 1)
  return d.toISOString()
}
function fetchPage(n, all = false) {
  return api('report', { class: props.room, ...applied.value, page: n, export: all })
}
async function load(n = 0) {
  if (!n) applied.value = { ...filters, from: date(filters.from), to: date(filters.to, true) }
  page.value = n
  data.value = await fetchPage(n)
}
async function download() {
  const lines = [
    [
      'ID siswa',
      'Siswa',
      'Tugas',
      'Status terkini',
      'Percobaan',
      'Tanggal hasil',
      'Nilai',
      'Akurasi (%)',
      'Per subtes',
      'Penyelesaian (%)',
      'Feedback',
    ],
  ]
  for (let n = 0; ; n++) {
    const d = await fetchPage(n, true)
    if (!d) return
    for (const r of d.rows)
      lines.push([
        r.uid,
        r.nama,
        r.title,
        r.status,
        r.result,
        r.date,
        r.grade,
        r.grade,
        r.subjects,
        r.completion,
        r.feedback,
      ])
    if (d.rows.length < 20) break
  }
  const quote = (v) =>
    '"' +
    String(v ?? '')
      .replace(/^\s*[=+\-@]/, "'$&")
      .replaceAll('"', '""') +
    '"'
  const url = URL.createObjectURL(
    new Blob(['\ufeff' + lines.map((row) => row.map(quote).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'kelas-' + props.room + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  notice.value = 'Laporan CSV siap.'
}
onMounted(() => load())
</script>
<template>
  <div class="stack">
    <section class="sheet stack">
      <div class="split">
        <ClassPicker
          v-model="filters.student"
          :room="room"
          kind="members"
          label="Siswa"
          optional
        /><ClassPicker v-model="filters.task" :room="room" kind="tasks" label="Tugas" optional />
      </div>
      <div class="fields">
        <label class="field">Terbit sejak<input v-model="filters.from" type="date" /></label
        ><label class="field">Sampai<input v-model="filters.to" type="date" /></label>
        <button class="primary" :disabled="busy" @click="load()">Terapkan filter</button>
      </div>
    </section>
    <CommunityState :error="error" shape="table" :ready="!!data" :busy="busy" :notice="notice" @retry="load(page)" />
    <template v-if="data">
      <div class="line between">
        <h2>
          {{ data.students }} siswa · {{ data.completion ?? 0 }}% selesai · Rata-rata
          {{ data.average ?? 'belum tersedia' }}
        </h2>
        <button :disabled="busy || !data.rows.length" @click="download">Unduh CSV sesuai filter</button>
      </div>
      <section v-if="data.timeline?.length" class="sheet stack">
        <h2>Rata-rata per hari pengumpulan</h2>
        <div class="scroll">
          <div class="flex items-end gap-4">
            <div v-for="point in data.timeline" class="min-w-16 text-center">
              <strong>{{ point.score }}</strong>
              <div class="mx-auto w-8 rounded-t bg-blue-700" :style="{ height: point.score * 1.5 + 'px' }" />
              <small>{{ point.day.slice(5) }}</small>
            </div>
          </div>
        </div>
        <h2>Akurasi dan kesalahan</h2>
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>Subtes</th>
                <th>Kategori</th>
                <th>Akurasi</th>
                <th>Salah</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="x in data.breakdown">
                <td>{{ x.subject }}</td>
                <td>{{ x.category || 'Semua' }}</td>
                <td>{{ x.accuracy }}%</td>
                <td>{{ x.wrong }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="sheet stack">
        <h2>Pengumpulan dan perkembangan</h2>
        <p class="muted">
          Siswa yang belum mengumpulkan tampil dahulu. Penurunan membandingkan dua nilai terakhir. Bantuan
          disarankan bila nilai terbaru di bawah target tugas tersebut.
        </p>
        <p v-if="!data.rows.length">Belum ada siswa atau tugas terbit untuk filter ini.</p>
        <div class="scroll" v-else>
          <table>
            <thead>
              <tr>
                <th>Siswa</th>
                <th>Tugas</th>
                <th>Status</th>
                <th>Nilai</th>
                <th>Perkembangan siswa</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in data.rows">
                <td>{{ r.nama }}</td>
                <td>{{ r.title }}</td>
                <td>{{ r.status }}</td>
                <td>{{ r.score ?? 'Belum ada' }}</td>
                <td>
                  <p v-if="r.declining">Turun {{ r.prior }} → {{ r.latest }}</p>
                  <p v-if="r.help" class="text-amber-900">
                    Perlu bantuan · {{ r.latest }} dari target {{ r.goal }}
                  </p>
                  <span v-if="!r.help && !r.declining">{{ r.completion }}% selesai</span>
                </td>
                <td><button @click="$emit('feedback', r.uid, r.submitted ? r.task : 0)">Feedback</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <CommunityPager :page="page" :count="data.rows.length" @change="load" /></section
    ></template>
  </div>
</template>
