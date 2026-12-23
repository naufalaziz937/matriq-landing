<script setup>
import { subjectCodes } from '~/utils/curriculum'
import { useAuthStore } from '~/stores/api/auth'
definePageMeta({ layout: 'default' })
const auth = useAuthStore()
const admin = computed(() => Number(auth.user?.role) === 1)
const baseURL = useRuntimeConfig().public.apiBase
const { $appDialog } = useNuxtApp()
const exams = ref([])
const page = ref(1)
const current = ref(null)
const draft = ref(null)
const monitor = ref(null)
const session = ref(null)
const index = ref(0)
const question = computed(() => session.value?.questions?.[index.value])
const busy = ref(false)
const error = ref('')
const note = ref('')
const remaining = ref(0)
let deadline = 0
let timer
const date = value => new Date(value).toLocaleString('id-ID')
const codes = subjectCodes
const api = (path, method='GET', body, query) => $fetch(path, {
  baseURL, method, body, query, retry:0, timeout:15000,
  headers:{ Authorization:'Bearer '+auth.token }
}).then(r=>r.data)
const request = (path='', ...args) => api((admin.value ? '/admin' : '/user')+'/exams'+path,...args)
async function run(work, message='') {
  if (busy.value) return
  busy.value = true
  error.value = note.value = ''
  try { await work(); note.value = message }
  catch (e) { error.value = e.data?.message || 'Koneksi gagal. Periksa jaringan lalu coba lagi.' }
  finally { busy.value = false }
}
async function list(target=page.value) {
  exams.value = await request('', 'GET', undefined, {page:target})
  page.value = target
  current.value = draft.value = monitor.value = session.value = null
}
const banks = reactive([
  {label:'Bank soal',url:'/admin/questions',filter:{status:'active'},key:'question_ids',query:'',rows:[],page:1},
  {label:'Peserta',url:'/admin/users',filter:{role:2},key:'participants',query:'',rows:[],page:1}
])
async function search(bank,n=1) {
  bank.rows = await api(bank.url,'GET',undefined,{...bank.filter,page:n,limit:10,search:bank.query})
  bank.page = n
}
function local(value) {
  const d = new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
async function edit(item) {
  const data = item ? await request('/'+item.id) : null
  await Promise.all(banks.map(b=>search(b)))
  draft.value = {
    id:data?.id, title:data?.title || '', instructions:data?.instructions || '',
    opens_at:local(data?.opens_at || Date.now()), closes_at:local(data?.closes_at || Date.now()+3600000),
    question_ids:data?.questions.map(q=>q.id) || [], participants:data?.participants || [],
    durations:Object.fromEntries(codes.map(c=>[c,data?.durations[c] || 20]))
  }
}
async function save() {
  const d = draft.value
  await request(d.id ? '/'+d.id : '',d.id?'PUT':'POST',{
    ...d, opens_at:new Date(d.opens_at).toISOString(), closes_at:new Date(d.closes_at).toISOString()
  })
  await list()
}
async function remove(item) {
  if(await $appDialog.confirm({title:'Hapus draf?',message:item.title,type:'warning',confirmText:'Hapus'})){
    await run(async()=>{await request('/'+item.id,'DELETE');await list()},'Draf dihapus.')
  }
}
async function showMonitor(item) { monitor.value = await request('/'+item.id) }
function download() {
  const field = value => '"'+String(value??'').replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"'
  const csv = ['ID,Nama,Mulai,Selesai,Dijawab,Skor simulasi',...monitor.value.monitor.map(m=>
    [m.user_id,m.nama,m.started_at,m.submitted_at,m.answered,m.score].map(field).join(','))].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
  a.download = 'tryout-'+monitor.value.id+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function open(item,action='') {
  const data = await request('/'+item.id+action,action?'POST':'GET')
  current.value = item
  session.value = data
  index.value = 0
  remaining.value = Math.ceil(data.remaining || 0)
  deadline = performance.now()+1000*(data.remaining || 0)
}
const selected = computed(()=>session.value?.answers[question.value?.id] || {choice:null,flagged:false})
async function answer(change) {
  const id = question.value.id
  const data = {...selected.value,...change}
  await request('/'+current.value.id+'/answer','PUT',{question_id:id,...data})
  session.value.answers[id] = data
}
async function finish() {
  if(await $appDialog.confirm({title:'Kumpulkan ujian?',message:'Jawaban tidak bisa diubah setelah dikumpulkan.',confirmText:'Kumpulkan sekarang'})){
    await run(()=>open(current.value,'/submit'))
  }
}
function tick(){
  if (!session.value?.questions || busy.value) return
  remaining.value = Math.max(0,Math.ceil((deadline-performance.now())/1000))
  if(!remaining.value && !error.value) void run(()=>open(current.value))
}
onMounted(async()=>{
  if(![1,2].includes(Number(auth.user?.role))) return navigateTo('/dashboard')
  timer = setInterval(tick,500)
  await run(()=>list())
})
onUnmounted(()=>clearInterval(timer))
</script>

<template>
  <main class="exam mx-auto grid w-full min-w-0 max-w-5xl gap-4 p-3 sm:p-6">
    <header class="rounded-3xl bg-blue-800 p-5 text-white">
      <NuxtLink to="/tryout-recap" class="text-sm text-blue-100">← Rekap Tryout</NuxtLink>
      <h1 class="mt-2 text-2xl font-bold">Tryout Online</h1>
      <p class="mt-1 text-sm">Simulasi UTBK · Skor linear 0–1.000 berdasarkan proporsi benar</p>
    </header>
    <div v-if="error" role="alert" class="rounded-xl bg-orange-50 p-3 text-orange-900">
      {{ error }} <button :disabled="busy" @click="run(()=>session?.questions ? open(current) : list())">Muat ulang</button>
    </div>
    <p v-if="note" role="status" class="text-sm font-semibold text-blue-800">{{ note }}</p>
    <div v-if="busy && !session" class="h-20 animate-pulse rounded-xl bg-blue-100"></div>
    <fieldset :disabled="busy" class="grid min-w-0 gap-4">
      <button v-if="draft || monitor || session" class="justify-self-start" @click="run(()=>list())">Kembali ke daftar</button>
      <form v-if="draft" class="panel" @submit.prevent="run(save,'Draf tersimpan.')">
        <h2>{{ draft.id ? 'Edit paket' : 'Paket baru' }}</h2>
        <label>Judul paket<input v-model.trim="draft.title" required maxlength="150"></label>
        <label>Instruksi<textarea v-model="draft.instructions" rows="3"></textarea></label>
        <div class="grid gap-3 sm:grid-cols-2">
          <label>Mulai (waktu lokal)<input v-model="draft.opens_at" type="datetime-local" required></label>
          <label>Tutup (waktu lokal)<input v-model="draft.closes_at" type="datetime-local" required></label>
        </div>
        <p>Menit per subtes yang dipilih</p>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          <label v-for="code in codes" :key="code">{{ code }}<input v-model.number="draft.durations[code]" type="number" min="1" max="180" required></label>
        </div>
        <section v-for="bank in banks" :key="bank.key" class="grid min-w-0 gap-2 border-t pt-3">
          <h3>{{ bank.label }} · {{ draft[bank.key].length }} dipilih</h3>
          <p v-if="bank.key==='participants'">Kosongkan untuk membuka pendaftaran bagi semua siswa.</p>
          <div class="flex flex-wrap gap-2">
            <input v-model="bank.query" class="flex-1" :aria-label="'Cari '+bank.label" @keydown.enter.prevent="run(()=>search(bank))">
            <button type="button" @click="run(()=>search(bank))">Cari</button>
          </div>
          <p v-if="!bank.rows.length">Tidak ada hasil.</p>
          <label v-for="row in bank.rows" :key="row.user_id || row.id" class="rounded-xl bg-slate-50 p-2">
            <input v-model="draft[bank.key]" type="checkbox" :value="row.user_id || row.id">
            {{ row.user_id ? row.nama+' · #'+row.user_id : row.subtest+' · '+row.question }}
          </label>
          <div class="actions">
            <button type="button" :disabled="bank.page===1" @click="run(()=>search(bank,bank.page-1))">Sebelumnya</button>
            <button type="button" :disabled="bank.rows.length<10" @click="run(()=>search(bank,bank.page+1))">Berikutnya</button>
          </div>
        </section>
        <button class="primary" :disabled="!draft.question_ids.length">Simpan draf</button>
      </form>
      <section v-else-if="monitor" class="panel">
        <h2>{{ monitor.title }} · {{ monitor.monitor.length }} peserta</h2>
        <div class="actions"><button @click="run(()=>showMonitor(monitor))">Perbarui hasil</button><button class="primary" @click="download">Ekspor CSV</button></div>
        <article v-for="m in monitor.monitor" :key="m.user_id" class="rounded-xl bg-blue-50 p-3">
          <strong>{{ m.nama }} · #{{ m.user_id }}</strong> · {{ m.submitted_at ? 'Selesai' : m.started_at ? 'Mengerjakan' : 'Terdaftar' }} · {{ m.answered }} dijawab · Skor {{ m.score ?? '—' }}
        </article>
      </section>
      <section v-else-if="session?.result" class="panel">
        <h2>{{ current.title }} · Skor {{ session.result.total_score }}</h2>
        <div class="actions"><span v-for="c in codes" :key="c">{{ c }} {{ session.result[c.toLowerCase()] ?? '—' }}</span></div>
        <p v-if="!session.review">Pembahasan tersedia setelah {{ date(session.closes_at) }}.</p>
        <article v-for="(q,i) in session.review" :key="q.id" class="grid gap-2 border-t pt-3">
          <strong>{{ i+1 }}. {{ q.question }}</strong>
          <img v-if="q.question_image_url" :src="q.question_image_url" alt="Ilustrasi soal">
          <p v-for="o in q.options" :key="o.key">{{ o.key }}. {{ o.text }}</p>
          <b>Jawabanmu {{ session.answers[q.id]?.choice || '—' }} · Kunci {{ q.correct_answer }}</b>
          <p>{{ q.explanation }}</p>
          <img v-if="q.explanation_image_url" :src="q.explanation_image_url" alt="Ilustrasi pembahasan">
        </article>
      </section>
      <section v-else-if="question" class="panel">
        <h2>{{ session.subtest }} · {{ Math.floor(remaining/60) }}:{{ String(remaining%60).padStart(2,'0') }}</h2>
        <nav class="actions" aria-label="Nomor soal">
          <button v-for="(q,i) in session.questions" :key="q.id" :class="{marked:session.answers[q.id]?.flagged,primary:index===i}" @click="index=i">{{ i+1 }}{{ session.answers[q.id]?.choice ? ' ✓' : '' }}</button>
        </nav>
        <p class="whitespace-pre-line">{{ question.question }}</p>
        <img v-if="question.question_image_url" :src="question.question_image_url" alt="Ilustrasi soal">
        <button v-for="o in question.options" :key="o.key" class="text-left" :aria-pressed="selected.choice===o.key" :class="{primary:selected.choice===o.key}" @click="run(()=>answer({choice:o.key}),'Jawaban tersimpan.')">{{ o.key }}. {{ o.text }}</button>
        <div class="actions">
          <button :class="{marked:selected.flagged}" :aria-pressed="selected.flagged" @click="run(()=>answer({flagged:!selected.flagged}),'Penanda tersimpan.')">Ragu-ragu</button>
          <button class="primary" @click="finish">Kumpulkan ujian</button>
        </div>
      </section>
      <template v-else>
        <button v-if="admin" class="primary justify-self-start" @click="run(()=>edit())">Buat paket</button>
        <p v-if="!busy && !exams.length" class="panel">Belum ada paket di halaman ini.</p>
        <article v-for="item in exams" :key="item.id" class="panel">
          <h2>{{ item.title }}</h2>
          <p>{{ date(item.opens_at) }} – {{ date(item.closes_at) }}</p>
          <div class="actions"><strong>{{ item.count }} soal</strong><span v-for="(n,c) in item.durations" :key="c">{{ c }} · {{ n }} menit</span></div>
          <p class="whitespace-pre-line">{{ item.instructions }}</p>
          <div v-if="admin" class="actions">
            <strong>{{ item.published ? 'Terbit' : 'Draf' }}</strong>
            <button v-if="!item.published" @click="run(()=>edit(item))">Edit</button>
            <button class="primary" @click="run(async()=>{await request('/'+item.id+'/publish','POST',{published:!item.published});await list()})">{{ item.published ? 'Tarik publikasi' : 'Terbitkan' }}</button>
            <button @click="run(()=>showMonitor(item))">Pantau peserta</button>
            <button v-if="!item.published" @click="remove(item)">Hapus draf</button>
          </div>
          <div v-else>
            <p v-if="!item.started_at" class="mb-3 text-sm">Satu kesempatan. Waktu terus berjalan saat keluar. Subtes berganti otomatis. Mengumpulkan akan mengakhiri seluruh ujian.</p>
            <button v-if="item.submitted_at" @click="run(()=>open(item))">Hasil · {{ item.score }}</button>
            <button v-else-if="item.started_at" class="primary" @click="run(()=>open(item))">Lanjutkan ujian</button>
            <button v-else-if="item.registered" class="primary" @click="run(()=>open(item,'/start'))">Mulai ujian</button>
            <button v-else class="primary" @click="run(async()=>{await request('/'+item.id+'/register','POST');await list()},'Pendaftaran berhasil.')">Daftar tryout</button>
          </div>
        </article>
        <div v-if="page>1 || exams.length===50" class="actions">
          <button :disabled="page===1" @click="run(()=>list(page-1))">Sebelumnya</button>
          <button :disabled="exams.length<50" @click="run(()=>list(page+1))">Berikutnya</button>
        </div>
      </template>
    </fieldset>
  </main>
</template>

<style scoped>
.exam{overflow-wrap:anywhere;color:#172554}
.panel{display:grid;gap:1rem;min-width:0;background:white;border:1px solid #dbeafe;border-radius:1.25rem;padding:clamp(.75rem,3vw,1.5rem)}
h2,h3{font-weight:750;font-size:1.15rem}
.actions{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
button{background:#eff6ff;color:#1e40af;font-size:.875rem;font-weight:650;border-radius:.8rem;padding:.65rem .9rem;transition:background .15s}
button.primary{background:#1d4ed8;color:white}
button.marked{background:#fde68a;color:#78350f}
button:disabled{opacity:.55}
input:not([type=checkbox]),textarea{display:block;min-width:0;width:100%;border:1px solid #bfdbfe;padding:.6rem;border-radius:.75rem;background:white}
label{min-width:0;font-weight:550}
img{max-height:20rem;max-width:100%;object-fit:contain}
</style>
