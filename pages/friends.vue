<script setup>
import { Search, ShieldCheck } from 'lucide-vue-next'
const { api, busy, error, notice, copy, role } = useCommunity('/showcase')
const tabs = {
  friends: 'Teman',
  incoming: 'Masuk',
  outgoing: 'Terkirim',
  search: 'Cari',
  blocked: 'Diblokir',
}
const route = useRoute()
const filter = computed(() => role.value===1 ? "search" : Object.hasOwn(tabs,route.query.tab) ? route.query.tab : 'friends')
const handle = ref(''),
  rows = ref([]),
  page = ref(0),
  open = ref(false),
  me = ref()
let timer,
  version = 0
const paging = ref(false)
async function load(n = 0) {
  paging.value = n !== page.value
  const id = ++version
  error.value=''
  if (filter.value === 'search' && handle.value.trim().replace(/^@/, '').length < 2) {
    page.value = 0
    rows.value = []
    paging.value = false
    return
  }
  const data = await api(filter.value === 'search' ? 'search' : 'friends', {
    handle: handle.value.trim(),
    filter: filter.value,
    page: n,
  })
  if (data && version === id) {
    page.value = n
    rows.value = data.rows
    open.value = data.open
  }
}
function tab(k) {
  return navigateTo({path:'/friends',query:{tab:k}})
}
watch(filter, () => {
  clearTimeout(timer)
  rows.value = []
  notice.value = ''
  load()
})
watch(handle, () => {
  clearTimeout(timer)
  rows.value=[]
  notice.value=""
  version++
  timer = setTimeout(() => load(), 350)
})
const undoPerson=ref(null)
onBeforeUnmount(()=>{clearTimeout(timer)})
onMounted(async () => {
  me.value = await api('own')
  open.value = !!me.value?.listed
  await load()
})
async function change(op, p) {
  if (busy.value || (op==="request" && p.status)) return
  if(op==='private'&&!confirm('Nonaktifkan pencarian, batalkan permintaan dan keluar dari grup belajar?'))return
  const removed=op==='unfriend'
  undoPerson.value=null
  if (await api(op, { code: p?.code, compact: true }, '/user/social')) {
    if(op==='request'){ p.status='pending';p.outgoing=true }
    if(op==='public'||op==='private') open.value=op==='public'
    notice.value=removed?'Pertemanan dengan @'+p.handle+' dihapus.':op==='block'?'Pengguna diblokir.':op==='request'?'Permintaan dikirim ke @'+p.handle+'.':op==='accept'?'Kamu dan @'+p.handle+' sekarang berteman.':'Perubahan disimpan.'
    if(removed)undoPerson.value=p
    if(op==='undo')notice.value='Pertemanan dipulihkan.'
    await load(rows.value.length===1&&page.value>0&&filter.value!=='search'?page.value-1:page.value)
  }
}
</script>
<template>
  <div class="mq stack people">
    <div class="line between">
      <h1>Teman</h1>
    </div>
    <p class="muted">Nama tampilan, username, foto, dan bio kini publik untuk semua profil yang dapat dibuka, termasuk akun lama.</p>
    <details v-if="me && role===2" class="privacy">
      <summary><ShieldCheck :size="18"/> {{open?'Profil dapat dicari':'Pencarian profil nonaktif'}} <span class="ml-auto">Atur</span></summary>
      <div class="stack p-4">
        <NuxtLink to="/profile">@{{me.handle}}</NuxtLink>
        <p>{{open?'Identitas profil dapat dilihat saat pencarian aktif. Periksa Edit profil sebelum berbagi.':'Aktifkan agar teman bisa menemukanmu dan kamu bisa mengirim permintaan.'}}</p>
        <div class="line">
          <button v-if="open" @click="copy('/profile?u=' + me.handle)">Salin profil</button>
          <label><MatriqSwitch :checked="open" :disabled="busy" @change="change(open ? 'private' : 'public')"/> Izinkan pencarian profil</label>
        </div>
      </div>
    </details>
    <nav v-if="role===2" class="tabs">
      <button v-for="(label, k) in tabs" :key="k" :aria-pressed="filter === k" @click="tab(k)">
        {{ label }}
      </button>
    </nav>
    <label v-if="filter==='search'" class="relative">
      <Search class="absolute left-4 top-3.5" :size="20"/>
      <input v-model="handle" type="search" aria-label="Cari teman" placeholder="Nama atau @username" maxlength="60" class="!pl-12 !h-12"/>
    </label>
    <FriendToast :message="notice" :undo="!!undoPerson" :busy="busy" @close="notice='';undoPerson=null" @undo="change('undo',undoPerson)"/>
    <CommunityState
      :busy="busy" :ready="!!rows.length" :paging="paging"
      :error="error"

      :empty="rows.length ? '' : filter === 'search' ? handle.trim().replace(/^@/,'').length<2 ? 'Masukkan minimal dua karakter.' : 'Akun tidak ditemukan atau tidak tersedia.' : 'Belum ada akun di daftar ini.'"
      @retry="load(page)"
    />
    <section v-if="rows.length" class="sheet results">
      <article v-for="p in rows" :key="p.code" class="row">
        <div class="person">
          <strong v-if="p.status==='blocked'">@{{p.handle}} · Diblokir</strong>
          <NuxtLink v-else class="identity" :to="'/profile?u='+p.handle">
            <MatriqAvatar :src="p.photo" :name="p.name||p.handle" :size="48"/>
            <span>@{{p.handle}}<small class="block font-normal">{{p.name || p.handle}}</small></span>
          </NuxtLink>
          <FriendActions v-if="role===2" :status="p.status" :outgoing="p.outgoing" :can-request="open" :busy="busy" @change="change($event,p)"/>
        </div>
        <p v-if="role===2 && !open && !p.status" class="muted mt-2">Aktifkan pencarian profil untuk menambah teman.</p>
        <p v-if="p.activity">{{p.activity.source}} · {{ communityDate(p.activity.at) }}</p>
        <p v-if="p.achievement">{{p.achievement}}</p>
        <div v-if="p.status==='friends'" class="line mt-2">
          <NuxtLink :to="'/profile?opponent='+p.handle+'#matches'">Head-to-head</NuxtLink>
          <NuxtLink class="btn primary" :to="'/play?invite='+p.handle">Ajak tanding</NuxtLink>
        </div>
      </article>
    </section>
    <CommunityPager :page="page" :count="rows.length" @change="load" />
  </div>
</template>
<style scoped>
.people{max-width:840px}
.privacy{border-radius:14px;background:var(--learn-surface)}
.privacy summary{width:100%;justify-content:flex-start}
.people .results{padding:0 1rem}
.person,.identity{display:flex;align-items:center;gap:.65rem}
.person{justify-content:space-between;flex-wrap:wrap}
.person .identity{flex:1 1 7rem}
.people .identity{text-decoration:none;min-width:0;font-size:1rem}
@media(max-width:480px){.people .tabs button{padding-inline:.38rem;font-size:.79rem}}
</style>
