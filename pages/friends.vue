<script setup>
import { Plus, Search, Check, ShieldCheck } from 'lucide-vue-next'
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
onBeforeUnmount(() => clearTimeout(timer))
onMounted(async () => {
  me.value = await api('own')
  open.value = !!me.value?.listed
  await load()
})
async function change(op, p) {
  if (busy.value || (op==="request" && p.status)) return
  if (
    ['private', 'block'].includes(op) &&
    !confirm(
      op === 'block'
        ? 'Blokir akun ini dan putuskan pertemanan?'
        : 'Nonaktifkan kode, batalkan permintaan dan keluar dari grup belajar?',
    )
  )
    return
  if (await api(op, { code: p?.code, compact: true }, '/user/social')) {
    if(op==='request'){ p.status='pending';p.outgoing=true }
    if(op==='public'||op==='private') open.value=op==='public'
    notice.value = op === 'request' ? 'Permintaan dikirim ke @'+p.handle+'.' : op==='accept' ? 'Kamu dan @'+p.handle+' sekarang berteman.' : 'Perubahan disimpan.'
    await load(page.value)
  }
}
</script>
<template>
  <div class="mq stack people">
    <div class="line between">
      <h1>Teman</h1>
      <NuxtLink v-if="role===2" to="/profile#matches">Riwayat pertandingan</NuxtLink>
    </div>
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
    <CommunityState
      :busy="busy" :ready="!!rows.length" :paging="paging"
      :error="error"
      :notice="notice"
      :empty="rows.length ? '' : filter === 'search' ? handle.trim().replace(/^@/,'').length<2 ? 'Masukkan minimal dua karakter.' : 'Akun tidak ditemukan atau tidak tersedia.' : 'Belum ada akun di daftar ini.'"
      @retry="load(page)"
    />
    <section v-if="rows.length" class="sheet results">
      <article v-for="p in rows" :key="p.code" class="row">
        <div class="person">
          <strong v-if="p.status==='blocked'">@{{p.handle}} · Diblokir</strong>
          <NuxtLink v-else class="identity" :to="'/profile?u='+p.handle">
            <MatriqAvatar :src="p.photo" :name="p.name||p.handle" :size="48"/>
            <span>@{{p.handle}}<small class="block font-normal">{{p.name || 'Nama privat'}}</small></span>
          </NuxtLink>
          <ManageAccount v-if="role===1" :id="p.manageId"/>
          <button v-else-if="!p.status" class="add" aria-label="Tambah teman" :disabled="busy || !open" @click="change('request',p)">
            <Plus :size="20"/><span class="hidden sm:inline">Tambah teman</span>
          </button>
          <button v-else-if="p.status==='pending'&&!p.outgoing" class="primary" :disabled="busy" @click="change('accept',p)">Terima</button>
          <span v-else-if="p.status!=='blocked'" class="state"><Check :size="16"/>{{p.status==='friends'?'Teman':'Terkirim'}}</span>
        </div>
        <p v-if="role===2 && !open && !p.status" class="muted mt-2">Aktifkan pencarian profil untuk menambah teman.</p>
        <p v-if="p.activity">{{p.activity.source}} · {{ communityDate(p.activity.at) }}</p>
        <p v-if="p.achievement">{{p.achievement}}</p>
        <div v-if="p.status==='friends'" class="line mt-2">
          <NuxtLink :to="'/profile?opponent='+p.handle+'#matches'">Head-to-head</NuxtLink>
          <NuxtLink class="btn primary" :to="'/play?invite='+p.handle">Ajak tanding</NuxtLink>
        </div>
        <details v-if="role===2 && (open || p.status==='blocked')" class="more">
          <summary>Opsi pertemanan</summary>
          <div class="line">
            <button v-if="p.status" :disabled="busy" @click="change('remove',p)">{{p.status==='blocked'?'Buka blokir':p.status==='friends'?'Hapus teman':p.outgoing?'Batalkan':'Tolak'}}</button>
            <button v-if="p.status!=='blocked'" class="danger" :disabled="busy" @click="change('block',p)">Blokir</button>
          </div>
        </details>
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
.person,.identity,.state{display:flex;align-items:center;gap:.65rem}
.person{justify-content:space-between}
.people .identity{text-decoration:none;min-width:0;font-size:1rem}
.person .add,.state{flex:none;min-width:44px;background:#ffc443;color:#151b45!important;border:2px solid #151b45;box-shadow:3px 3px #151b45}
.state{background:#78dcc2;font-weight:800;padding:.3rem .55rem;gap:.2rem;border-radius:.7rem;font-size:.78rem;box-shadow:none}
.add:hover:enabled{transform:translate(-1px,-2px)}
.add:active:enabled{transform:translate(2px,2px);box-shadow:none}
.more summary{padding:0;background:none;border:none;box-shadow:none;color:var(--learn-muted);font-size:.8rem}
@media(max-width:480px){.person .add{padding:.45rem}.people .tabs button{padding-inline:.38rem;font-size:.79rem}}
</style>
