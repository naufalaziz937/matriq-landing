<script setup>
import { Search, X, History } from 'lucide-vue-next'
import { useAuthStore } from '~/stores/api/auth'
import { useSupportSettingsStore } from '~/stores/api/supportSettings'
import { featureVisible } from '~/utils/featureVisibility'
import { getMenuByRole } from '~/utils/roles'

defineProps({ compact:Boolean })
const route = useRoute()
const auth = useAuthStore()
const branding = useSupportSettingsStore()
const baseURL = useRuntimeConfig().public.apiBase
const role = computed(() => Number(auth.user?.role))
const allowed = path => featureVisible(branding.users,path,role.value)
const trigger=ref(), input = ref(), open = ref(false), expanded = ref(false)
const query = ref(''), term = computed(() => query.value.trim().toLowerCase())
const recent = ref([]), loading = ref(false), failed = ref(false), remote = ref([])
const emit=defineEmits(['search'])
watch(query,q=>emit('search',q))
const storageKey = computed(() => 'mq.search.' + (auth.user?.user_id ?? auth.user?.id) + '.' + role.value)
const groups = computed(() => {
  if (!term.value) return []
  const links = [
    ...getMenuByRole(role.value),
    {label:'Profil saya',path:'/profile'}, {label:'Edit profil',path:'/showcase'},
    {label:'Pengaturan akun',path:'/account'}, {label:'Kumpulan rumus',path:'/tools?tab=formula'},
    {label:'Kamus UTBK',path:'/tools?tab=word'},
    ...(role.value===2 ? [{label:'Cari teman',path:'/friends?tab=search'}] : [])
  ].filter(x=>x.path && allowed(x.path.split('?')[0]) && x.label?.toLowerCase().includes(term.value))
  const rows = [...new Map(links.map(x=>[x.path,x])).values()]
  return [{title:'Fitur & halaman', rows}, ...remote.value].filter(x=>x.rows.length)
})
function remember(items) {
  recent.value = items
  try {sessionStorage.setItem(storageKey.value,JSON.stringify(items))} catch {}
}
function choose() {
  if(term.value) remember([query.value.trim(), ...recent.value.filter(x=>x.toLowerCase()!==term.value)].slice(0,5))
  query.value=''
  open.value=false
  expanded.value=false
}
function go() {
  const first = groups.value[0]?.rows[0]
  if(first){ choose(); navigateTo(first.path) }
}
async function activate() {
  expanded.value=true
  await nextTick()
  input.value?.focus()
  open.value=true
}
function shortcut(e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k' && !e.altKey) {
    e.preventDefault()
    activate()
  }
}
watch(storageKey, key=>{
  recent.value=[]
  try {
    const values=JSON.parse(sessionStorage.getItem(key))
    if(Array.isArray(values)) recent.value=values.filter(x=>typeof x==='string').slice(0,5)
  } catch {}
},{immediate:true})
onMounted(()=>window.addEventListener('keydown',shortcut))
onBeforeUnmount(()=>window.removeEventListener('keydown',shortcut))
watch(()=>route.fullPath,()=>{ open.value=false; expanded.value=false; query.value='' })
watch(open,show=>{ if(!show){ expanded.value=false; if(document.activeElement===input.value) trigger.value?.focus() } })
const subjects = ['PU','PPU','PBM','PK','LIP','LBE','PM']
const topics = new Map()
watch(storageKey,()=>topics.clear())
watch([term,open,role],([q,active,r],_,cleanup)=>{
  remote.value=[]
  failed.value=false
  loading.value=active && q.replace(/^@/,'').length>=2 && !!auth.token
  if(!loading.value) return
  const controller = new AbortController()
  const {signal} = controller
  const timer = setTimeout(async ()=>{
    const jobs = []
    function source(title,path,body,params,map) {
      jobs.push($fetch(path,{baseURL,signal,headers:{Authorization:'Bearer '+auth.token},
        method:body?'POST':'GET',body,query:params,retry:0,timeout:9000})
        .then(result=>{
          if(signal.aborted) return
          const data=result.data
          const list=data?.rows ?? data?.data ?? data
          if(Array.isArray(list)) remote.value.push({title,rows:list.map(map).filter(Boolean).slice(0,5)})
        }).catch(()=>{if(!signal.aborted) failed.value=true}))
    }
    const prefix = ['', 'admin','user','tutor'][r]
    if([1,2].includes(r) && allowed('/friends')) source('Pengguna','/showcase',{op:'search',handle:q},null,
      x=>({label:'@'+x.handle,detail:x.name,photo:x.photo,path:'/profile?u='+x.handle}))
    if(!q.startsWith('@')) {
      if(allowed('/quiz')) source('Quiz Kilat','/quiz',{op:'catalog',search:q,page:1,limit:12},null,
        x=>({label:x.title,path:r===2?'/quiz?pack='+x.id:'/quiz?search='+encodeURIComponent(x.title)}))
      if(allowed('/tools')) for (const kind of ['formula','word']) {
        source(kind==='formula'?'Kumpulan rumus':'Kamus UTBK','/'+prefix+'/reference',
          {op:'list',kind,search:q,subject:'',level:'',status:'',page:0,limit:12},null,
          x=>({label:x.title,detail:x.subject,path:'/tools?tab='+kind+'&id='+x.id+'&subject='+encodeURIComponent(x.subject||'')}))
      }
      if(r===2 && allowed('/practice/start')) {
        jobs.push(Promise.all(subjects.map(async code=>{
          if(topics.has(code)) return topics.get(code)
          try {
            const res=await $fetch('/user/practice/subtests/'+code+'/categories',
              {baseURL,signal,headers:{Authorization:'Bearer '+auth.token},retry:0,timeout:9000})
            const list=res.data.map(x=>({label:x.name,detail:code,
              path:'/practice/configure/'+code+'?topic='+encodeURIComponent(x.name)}))
            if(!signal.aborted) topics.set(code,list)
            return list
          } catch {
            if(!signal.aborted) failed.value=true
            return []
          }
        })).then(lists=>{
          if(!signal.aborted) remote.value.push({title:'Materi belajar',
            rows:lists.flat().filter(x=>x.label.toLowerCase().includes(q)).slice(0,5)})
        }))
      }
      if((r===1||r===3) && allowed(r===1?'/question-bank':'/my-questions')) source('Bank soal','/'+prefix+'/questions',undefined,
        {search:q,page:1,limit:12},x=>({label:String(x.question||x.subtest).slice(0,110),detail:x.subtest,
          path:r===1?'/question-bank/'+(x.id??x.question_id):'/my-questions?search='+encodeURIComponent(q)+'&detail='+x.id}))
    }
    await Promise.all(jobs)
    if(!signal.aborted) loading.value=false
  },350)
  cleanup(()=>{clearTimeout(timer);controller.abort()})
})
</script>
<template>
  <div :class="compact?'shrink-0':'relative order-3 w-full lg:order-none lg:max-w-md lg:flex-1'">
    <button v-if="compact" ref="trigger" aria-label="Pencarian global" title="Cari di MatrIQ (Ctrl + K)" class="grid size-10 place-items-center rounded-xl border-2 border-slate-900 bg-white" @click="activate"><Search :size="19"/></button>
    <div v-show="!compact || expanded" :class="compact?'fixed inset-x-3 top-3 z-[101] mx-auto max-w-xl':'relative'">
      <Search class="absolute left-3 top-3 pointer-events-none" :size="19"/>
      <input ref="input" v-model="query" type="text" role="searchbox" aria-label="Cari soal atau topik"
        placeholder="Cari di MatrIQ" maxlength="60" autocomplete="off"
        class="w-full min-h-11 rounded-xl border-2 border-slate-900 bg-white pl-10 pr-14 text-base"
        @focus="open=true" @click="open=true" @input="open=true" @keydown.enter.prevent="go">
      <button v-if="query || compact" aria-label="Hapus pencarian" class="absolute right-2 top-1 p-2" @click="query ? (query='',input.focus()) : open=false"><X :size="18"/></button>
      <kbd v-else class="absolute right-3 top-3 text-xs font-bold pointer-events-none">Ctrl K</kbd>
      <FlyoutPanel v-model="open" :anchor="input" :width="0" search label="Hasil pencarian menu" class="mq-quick-search">
        <template v-if="!term">
          <p class="p-3 font-bold">{{ recent.length?'Pencarian terakhir':'Cari fitur, pengguna, materi atau soal' }}</p>
          <button v-for="q in recent" :key="q" class="flex gap-2 items-center p-3" @click="query=q;input.focus()"><History :size="16"/>{{ q }}</button>
          <button v-if="recent.length" class="p-3 text-sm" @click="remember([]);input.focus()">Hapus riwayat</button>
        </template>
        <section v-for="group in groups" :key="group.title">
          <h3 class="px-3 pt-3 text-xs font-bold uppercase tracking-wide">{{ group.title }}</h3>
          <NuxtLink v-for="item in group.rows" :key="item.path" :to="item.path" :external="item.path.includes('?') && item.path.split('?')[0]===route.path && route.path!=='/friends'" class="flex items-center gap-3 rounded-lg p-3 hover:bg-blue-50" @click="choose">
            <MatriqAvatar v-if="group.title==='Pengguna'" :src="item.photo" :name="item.detail||item.label" :size="34"/>
            <span class="min-w-0 break-words">{{ item.label }}<small v-if="item.detail" class="block">{{ item.detail }}</small></span>
          </NuxtLink>
        </section>
        <p v-if="loading" role="status" class="p-3">Mencari…</p>
        <p v-else-if="failed" role="status" class="p-3">Sebagian hasil belum bisa dimuat.</p>
        <p v-else-if="term && !groups.length" role="status" class="p-3">{{term.length<2?'Ketik minimal dua karakter.':'Tidak ada hasil. Coba kata lain.'}}</p>
      </FlyoutPanel>
    </div>
  </div>
</template>
