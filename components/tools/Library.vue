<script setup>
const { $appDialog } = useNuxtApp()
import RichText from '~/components/practice/RichText.vue'
import SaveItem from '~/components/SaveItem.vue'
import {useAuthStore} from '~/stores/api/auth'
import {usePlanning} from '~/composables/usePlanning'
import ReferenceTabs from './ReferenceTabs.vue'
import {subjectNames} from '~/utils/curriculum'
import {lipGroups,lipGroup} from '~/utils/lip'
const ReferenceExcel=defineAsyncComponent(()=>import('./ReferenceExcel.vue'))
const spreadsheet=ref('')
const Editor=defineAsyncComponent(()=>import('./Editor.vue'))
import Entry from './Entry.vue'
import {Search,RotateCcw} from 'lucide-vue-next'
const props=defineProps({tab:String})
const auth=useAuthStore(),student=Number(auth.user.role)===2,admin=Number(auth.user.role)===1
const {call,busy,error}=usePlanning('reference')
const list=usePlanning('reference')
const q=reactive({sort:'',limit:12,category_id:0,kind:props.tab,category:'',level:'',subject:'PU',lip_group:'',search:'',status:'',page:0,id:Number(useRoute().query.id)||0})
const data=ref(),item=ref(),draft=ref(),message=ref(''),reason=ref(''),recent=ref([])
const clearHistory=()=>{recent.value=[];localStorage.removeItem(historyKey())}
const historyKey=()=> 'matriq.terms.'+auth.user.user_id+'.'+q.subject
const word=props.tab==='word',states={draft:'Draf',pending:'Dalam tinjauan',live:'Terbit'}
const topicKind=computed(()=>word?(q.subject==='LBE'?'en':'id'):'formula')
const categories=computed(()=>data.value?.topics.filter(t=>t.kind===topicKind.value&&t.subject===q.subject&&(!q.lip_group||lipGroup(t.name)===q.lip_group))||[])
const filtered=computed(()=>Boolean(q.search||q.level||q.category||q.status))
const bulk=ref()
const scope=computed(()=>({kind:q.kind,subject:q.subject,category_id:q.category_id,lip_group:q.lip_group,level:q.level,status:q.status,search:q.search}))
const sorts={'':'Urutan standar',newest:'Terbaru',oldest:'Terlama',name_asc:'Nama A–Z',name_desc:'Nama Z–A',updated_desc:'Baru diperbarui',updated_asc:'Paling lama diperbarui',...(!word?{difficulty_asc:'Level terendah',difficulty_desc:'Level tertinggi'}:{})}
const params=useListQuery({
 subject:listSubject('PU'),group:listGroup,category:listId,difficulty:listChoice(word?[]:['1','2','3','4']),status:listChoice(student?[]:['active','pending','draft']),
 search:listText,sort:listChoice(Object.keys(sorts)),page:listNumber(),limit:listChoice(['12','24','48'],'12'),id:listId
},()=>({subject:q.subject,group:q.lip_group,category:q.category_id||'',difficulty:q.level,status:q.status==='live'?'active':q.status,search:q.search,sort:q.sort,page:q.page+1,limit:q.limit,id:q.id||''}),s=>{restore(s);load(q.page,true)}, {keep:['tab']})
function restore(s){
 clearTimeout(timer)
 Object.assign(q,{subject:s.subject,lip_group:s.group,category_id:Number(s.category),level:s.difficulty,status:s.status==='active'?'live':s.status,search:s.search,sort:s.sort,page:s.page-1,limit:Number(s.limit),id:Number(s.id)})
 q.category=categories.value.find(t=>t.id===q.category_id)?.name||''
 resetCat();item.value=null;draft.value=null
}
function resetFilters(){restore(params.decode({}));load()}
async function batch(op,p){
 const result=await call(op,p)
 if(result==null){const msg=error.value;error.value='';throw new Error(msg)}
 return result
}
const waiting=ref(true)
function create(){
 error.value='';message.value=''
 draft.value={kind:topicKind.value,category:q.category,subject:q.subject,level:word?'':'1',lip_group:q.lip_group}
}
function selectSubject(code){
 if(q.subject===code)return
 q.subject=code;q.lip_group='';q.category='';q.level=''
 resetCat();search(true)
}
watch(()=>q.subject,()=>{
 recent.value=[]
 if(student&&word&&import.meta.client)try{recent.value=JSON.parse(localStorage.getItem(historyKey())||'[]')}catch{}
},{immediate:true})
const cat=ref({})
function resetCat(t){cat.value=t?{...t,group:lipGroup(t.name),name:t.name.replace(/^(SAINTEK|SOSHUM) · /,'')}:{group:q.lip_group,kind:topicKind.value,subject:q.subject,name:'',quiz:''}}
resetCat()
let timer,queued=false,revision=0
async function load(page=0,replace=false){
 clearTimeout(timer)
 q.page=page
 params.write(replace)
 if(list.busy.value){queued=true;return}
 waiting.value=true
 const version=++revision
 const res=await list.call('list',{...q,subject:q.id?'':q.subject})
 if(queued){queued=false;return load(q.page)}
 if(version!==revision)return
 error.value=list.error.value
 waiting.value=false
 if(!res)return
 data.value=res
 if(res.invalid_category){q.category_id=0; q.page=0;params.write(true)}
 q.category=categories.value.find(t=>t.id===q.category_id)?.name||''
 item.value=q.id?res.rows[0]:null
 if(item.value){q.subject=item.value.subject;resetCat()}
 if(q.id&&!item.value)error.value='Materi ini sudah tidak tersedia.'
}
function search(immediate=false){
 q.category_id=categories.value.find(t=>t.name===q.category)?.id||0
 revision++;waiting.value=true;q.page=0;
 if(data.value)data.value.rows=[]
 q.id=0;item.value=null;message.value='';error.value=''
 clearTimeout(timer);if(immediate===true)load();else timer=setTimeout(()=>load(0,true),300)
}
function find(s){q.level='';q.search=s;q.kind=props.tab;q.category='';search()}
const detail=ref(), results=ref()
let lastRow
function open(x){
 lastRow=x.id
 item.value=x
 nextTick(()=>scrollToContent(detail.value,'start',true))
 if(student&&word){
 recent.value=[x.title,...recent.value.filter(s=>s!==x.title)].slice(0,6)
 try{localStorage.setItem(historyKey(),JSON.stringify(recent.value))}catch{}
 }
}
async function returnToList(){
 q.id=0
 item.value=null
 await load(q.page)
 await nextTick()
 const row=[...results.value?.querySelectorAll('[data-entry]')||[]].find(el=>el.dataset.entry===String(lastRow))
 scrollToContent(row?.querySelector('button')||results.value,'center',true)
}
async function change(op,params){
 if(['remove','drop_category','return'].includes(op)&&!await $appDialog.confirm({
   title: op==='return'?'Kembalikan ke draf?':'Hapus permanen?',
   message:op==='return'?'Materi tidak akan tampil sampai diterbitkan kembali.':'Data yang sudah dihapus tidak bisa dipulihkan.',
   confirmText:op==='return'?'Kembalikan':'Ya, hapus'
 }))return
 if(!await call(op,params))return
 if(op==='save'&&draft.value){
   q.subject=params.rows[0].subject;q.lip_group='';q.status='';q.level='';q.search=''
 }
 message.value=op==='report'?'Laporan terkirim.':op==='save'?(params.publication==='pending'?'Materi diajukan untuk ditinjau.':'Draf tersimpan.'):'Perubahan tersimpan.'
 if(op==='report'){reason.value='';return}
 resetCat();draft.value=null;item.value=null;q.id=0;q.category='';q.category_id=0;await load()
}
function imported(subject,status='draft'){
 Object.assign(q,{subject,search:'',status,category_id:0,category:'',lip_group:'',level:'',id:0})
 item.value=null
 resetCat()
 load()
}
function downloaded(n){
 spreadsheet.value=''
 message.value=n+' materi diekspor ke Excel.'
}
defineExpose({
 ready:computed(()=>!!data.value&&!busy.value&&!waiting.value&&!item.value),
 create,
 openSheet(mode){spreadsheet.value=mode;message.value=''}
})
onMounted(()=>{restore(params.init());load(q.page,true)})
onUnmounted(()=>clearTimeout(timer))
</script>
<template>
<ReferenceExcel v-if="spreadsheet&&!student" :mode="spreadsheet" :kind="tab" :subject="q.subject" :topics="data.topics" :states="states"
 @close="spreadsheet=''" @imported="imported" @downloaded="downloaded"/>
<p v-if="error&&!draft" role="alert" class="font-bold text-red-800">{{error}} <button @click="load()">Coba lagi</button></p>
<p v-if="message" role="status">{{message}}</p>
<Editor v-if="draft" :draft="draft" :topics="data.topics" :busy="busy" :admin="admin" :error="error"
 @cancel="draft=null;error=''" @save="(x,publication)=>change('save',{id:x.id,rows:[x],publication})"/>
<article v-if="item" ref="detail" tabindex="-1" class="learning-card space-y-4">
<button @click="returnToList">Kembali ke daftar</button>
<Entry :row="item"/>
<SaveItem v-if="student" :kind="tab" :item="item.id"/>
<div class="actions">
<button v-if="item.related" @click="find(item.related)">Terkait · {{item.related}}</button>
<template v-if="student">
<NuxtLink :to="{path:'/practice/configure/'+item.subject,query:{topic:item.practice||item.category}}">Latihan {{item.subject}}</NuxtLink>
<NuxtLink v-if="item.quiz" :to="{path:'/quiz',query:{subject:item.subject,topic:item.quiz}}">Quiz Kilat · {{item.quiz}}</NuxtLink>
<NuxtLink to="/roadmap">Roadmap</NuxtLink><NuxtLink to="/study-plan">Jadwal belajar</NuxtLink>
</template>
<template v-else>
<strong>{{states[item.status]}}</strong>
<button v-if="admin||item.status==='draft'" @click="draft=item">Edit</button>
<button v-if="item.status==='draft'" class="primary" @click="change('submit',{id:item.id})">Ajukan</button>
<template v-if="admin&&item.status!=='draft'">
<button v-if="item.status==='pending'" class="sun" @click="change('publish',{id:item.id})">Terbitkan</button>
<button @click="change('return',{id:item.id})">Kembalikan ke draf</button>
</template>
<button v-if="admin||item.status==='draft'" @click="change('remove',{id:item.id})">Hapus</button>
</template></div>
<details v-if="student"><summary>Laporkan kesalahan</summary>
<form class="space-y-2" @submit.prevent="change('report',{id:item.id,reason})"><label>Bagian mana yang perlu diperiksa?<textarea v-model="reason" minlength="5" maxlength="500" required/></label><button>Kirim laporan</button></form></details>
<div v-if="item.reports"><h2>Laporan</h2><p v-for="(r,i) in item.reports" :key="i">{{r}}</p><button @click="change('resolve',{id:item.id})">Tandai selesai</button></div>
</article>
<template v-else>
<section class="learning-card space-y-4">
<div class="flex flex-wrap items-center justify-between gap-3">
<h2>{{subjectNames[q.subject]}}</h2>
</div>
<ReferenceTabs :subject="q.subject" @select="selectSubject"/>
<div v-if="q.subject==='LIP'" role="group" aria-label="Kelompok bacaan" class="actions">
<button v-for="g in [{code:'',name:'Semua Materi'},...lipGroups]" :key="g.code" :aria-pressed="q.lip_group===g.code" :class="{sun:q.lip_group===g.code}" @click="q.lip_group=g.code;q.category='';resetCat();search(true)">{{g.name}}</button>
</div>
<div :class="['grid gap-3 sm:grid-cols-2',student?(word?'lg:grid-cols-[2fr_1fr]':'lg:grid-cols-[2fr_1fr_1fr]'):(word?'lg:grid-cols-3':'xl:grid-cols-4')]">
<label class="flex-1"><span class="flex gap-2"><Search :size="18"/>Cari {{word?'kata atau arti':'rumus atau simbol'}}</span><input v-model.trim="q.search" type="search" maxlength="120" @input="search" @keydown.enter="load()"></label>
<template v-if="!word"><label>Level<select v-app-select v-model="q.level" @change="search(true)"><option value="">Semua</option><option v-for="n in 4" :key="n">{{n}}</option></select></label></template>
<label v-if="categories.length">Kategori<select v-app-select v-model="q.category" @change="search(true)"><option value="">Semua kategori</option><option v-for="t in categories" :key="t.id">{{t.name}}</option></select></label>
<label v-if="!student">Status<select v-app-select v-model="q.status" @change="search(true)"><option value="">Semua</option><option v-for="(label,k) in states" :key="k" :value="k">{{label}}</option></select></label>
<label>Urutan<select v-app-select v-model="q.sort" @change="search(true)"><option v-for="(v,k) in sorts" :key="k" :value="k">{{v}}</option></select></label>
<label>Per halaman<select v-app-select v-model="q.limit" @change="search(true)"><option v-for="n in [12,24,48]" :value="n" :key="n">{{n}}</option></select></label>
<button class="reset-filter" type="button" @click="resetFilters"><RotateCcw :size="16" aria-hidden="true"/>Reset filter</button>
</div>
<BulkTools v-if="!student&&data" ref="bulk" :rows="data.rows" :scope="scope" :admin="admin" :loading="waiting||busy" :resource="word?'istilah':'rumus'" :request="batch" @done="n=>{message=n+' materi diperbarui.';load()}"/>
<div v-if="student&&word&&!q.search&&recent.length" class="actions">Terakhir dibuka
<button v-for="s in recent" :key="s" @click="find(s)">{{s}}</button><button @click="clearHistory()">Hapus riwayat</button></div>
<template v-if="!student">
<details v-if="admin"><summary>Kelola kategori</summary>
<div class="actions"><button @click="resetCat()">Kategori baru</button><button v-for="t in categories" :key="t.id" @click="resetCat(t)">{{t.name}}</button></div>
<form class="mt-3 grid gap-3 sm:grid-cols-2" @submit.prevent="change('category',{...cat,name:q.subject==='LIP'?cat.group+' · '+cat.name:cat.name})">
<label v-if="q.subject==='LIP'">Kelompok bacaan<select v-app-select v-model="cat.group" required><option v-for="g in lipGroups" :key="g.code" :value="g.code">{{g.name}}</option></select></label>
<label>Nama kategori<input v-model.trim="cat.name" required></label>
<label>Nama topik Quiz Kilat<input v-model.trim="cat.quiz"></label>
<div class="actions"><button>Simpan kategori</button><button v-if="cat.id" type="button" @click="change('drop_category',{id:cat.id})">Hapus kategori</button></div>
</form></details>
</template>
</section>
<div v-if="waiting||(!draft&&busy)" class="grid min-h-48 place-items-center" role="status"><MatriqLoader/></div>
<div v-else-if="data&&!error" ref="results" tabindex="-1" :key="[q.subject,q.lip_group,q.page].join('-')" class="results min-w-0">
<div v-if="!data.rows.length" class="grid justify-items-center gap-2 py-6 text-center">
<img src="/mascot/memandang.svg" width="104" height="104" alt="">
<h2>{{filtered?'Tidak ada hasil yang cocok':'Belum ada '+(word?'istilah':'rumus')+' untuk '+q.subject}}</h2>
<p class="text-sm">{{filtered?'Coba kata kunci lain atau ubah filter.':student?'Pilih subtes lain untuk melihat materi yang tersedia.':categories.length?'Tambahkan materi pertama dengan tombol di atas.':admin?'Buat kategori di Kelola kategori terlebih dahulu.':'Minta Admin menambahkan kategori untuk subtes ini.'}}</p>
</div>
<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
<article v-for="row in data.rows" :key="row.id" :data-entry="row.id" class="learning-card flex flex-col items-start gap-2">
<div class="reference-heading" :class="{ selectable: !student }">
<small class="font-bold text-blue-800">{{row.subject}} · {{row.category}} {{student?'':' · '+states[row.status]}} {{row.reports?' · Ada laporan':''}}</small>
<BulkCheck v-if="!student" :label="row.title" :checked="bulk?.has(row.id)" @toggle="bulk.toggle(row,$event)" />
</div>
<h2>{{row.title}}</h2>
<p v-if="row.notation" class="rounded-lg bg-amber-100 px-3 py-2 font-serif text-xl"><RichText :text="row.notation" math/></p>
<p class="mb-2 line-clamp-3">{{row.meaning}}</p>
<button class="mt-auto" :aria-label="'Buka '+row.title" @click="open(row)">Lihat contoh</button>
</article></div>
<MatriqPagination v-if="q.page||data.more" :page="q.page+1" :size="data.rows.length||1" :count="data.rows.length" :more="!!data.more" :busy="waiting||busy" @change="load($event-1)"/>
</div>
</template>
</template>
<style scoped>
.reference-heading.selectable {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 20px;
  width: 100%;
  align-items: start;
  gap: 16px;
  line-height: 24px;
}
.results article:has(.selectable) {
  overflow-wrap: anywhere;
}
.results article:has(.selectable input:checked) {
  border-color: #184bb5;
  box-shadow: inset 0 0 0 1px #184bb5;
  background: #edf5ff;
}
@media(prefers-reduced-motion:no-preference){
.results{animation:appear .2s ease-out}
@keyframes appear{from{opacity:.5;transform:translateY(4px)}}
}
</style>
