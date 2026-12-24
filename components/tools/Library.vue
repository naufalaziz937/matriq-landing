<script setup>
const { $appDialog } = useNuxtApp()
import RichText from '~/components/practice/RichText.vue'
import SaveItem from '~/components/SaveItem.vue'
import {useAuthStore} from '~/stores/api/auth'
import {usePlanning} from '~/composables/usePlanning'
import Editor from './Editor.vue'
import Entry from './Entry.vue'
import {Search} from 'lucide-vue-next'
const props=defineProps({tab:String})
const auth=useAuthStore(),student=Number(auth.user.role)===2,admin=Number(auth.user.role)===1
const {call,busy,error}=usePlanning('reference')
const q=reactive({kind:props.tab,category:'',level:'',subject:'',search:'',status:'',page:0,id:Number(useRoute().query.id)||0})
const data=ref(),item=ref(),draft=ref(),preview=ref([]),message=ref(''),reason=ref(''),recent=ref([])
const clearHistory=()=>{recent.value=[];localStorage.removeItem(key)}
const key='matriq.terms.'+auth.user.user_id
const word=props.tab==='word',states={draft:'Draf',pending:'Dalam tinjauan',live:'Terbit'}
const categories=computed(()=>data.value?.topics.filter(t=>t.kind===q.kind&&(!q.subject||t.subject===q.subject)||q.kind==='word'&&t.kind!=='formula')||[])
const cat=ref({})
function resetCat(t){cat.value=t?{...t}:{kind:word?'id':'formula',subject:word?'PPU':'PK',name:'',quiz:''}}
resetCat()
let timer,queued=false
async function load(page=0){
 clearTimeout(timer)
 q.page=page
 if(busy.value){queued=true;return}
 const res=await call('list',{...q})
 if(queued){queued=false;return load(q.page)}
 if(!res)return
 data.value=res
 item.value=q.id?res.rows[0]:null
 if(q.id&&!item.value)error.value='Materi ini sudah tidak tersedia.'
}
function search(){
 if(data.value)data.value.rows=[]
 q.id=0;item.value=null;message.value=''
 clearTimeout(timer);timer=setTimeout(()=>load(),250)
}
function find(s){q.subject='';q.level='';q.search=s;q.kind=props.tab;q.category='';search()}
function open(x){
 item.value=x
 if(student&&word){
 recent.value=[x.title,...recent.value.filter(s=>s!==x.title)].slice(0,6)
 try{localStorage.setItem(key,JSON.stringify(recent.value))}catch{}
 }
}
async function change(op,params){
 if(['remove','drop_category','return'].includes(op)&&!await $appDialog.confirm({
   title: op==='return'?'Kembalikan ke draf?':'Hapus permanen?',
   message:op==='return'?'Materi tidak akan tampil sampai diterbitkan kembali.':'Data yang sudah dihapus tidak bisa dipulihkan.',
   confirmText:op==='return'?'Kembalikan':'Ya, hapus'
 }))return
 if(!await call(op,params))return
 message.value=op==='report'?'Laporan terkirim.':op==='save'?'Draf tersimpan.':'Perubahan tersimpan.'
 if(op==='report'){reason.value='';return}
 resetCat();draft.value=null;item.value=null;preview.value=[];q.id=0;q.category='';await load()
}
async function file(e){
 const f=e.target.files[0];e.target.value=''
 if(f)preview.value=await call('preview',{},f)||[]
}
onMounted(()=>{
 if(student&&word)try{recent.value=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
 load()
})
onUnmounted(()=>clearTimeout(timer))
</script>
<template>
<p v-if="error" role="alert" class="font-bold text-red-800">{{error}} <button @click="load()">Coba lagi</button></p>
<p v-if="message" role="status">{{message}}</p>
<MatriqLoader v-if="busy"/>
<Editor v-if="draft" :draft="draft" :topics="data.topics" :busy="busy" @cancel="draft=null" @save="x=>change('save',{id:x.id,rows:[x]})"/>
<article v-else-if="item" class="learning-card space-y-4">
<button @click="q.id=0;item=null;load(q.page)">Kembali ke daftar</button>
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
<template v-else-if="data">
<section class="learning-card space-y-4">
<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
<label class="flex-1"><span class="flex gap-2"><Search :size="18"/>Cari {{word?'kata atau arti':'rumus atau simbol'}}</span><input v-model.trim="q.search" type="search" maxlength="120" @input="search" @keydown.enter="load()"></label>
<label v-if="word">Bahasa<select v-app-select v-model="q.kind" @change="q.category='';search()"><option value="word">Semua</option><option value="id">Indonesia</option><option value="en">Inggris</option></select></label>
<template v-if="!word"><label>Subtes<select v-app-select v-model="q.subject" @change="q.category='';search()"><option value="">Semua</option><option>PK</option><option>PM</option><option>PU</option></select></label><label>Level<select v-app-select v-model="q.level" @change="search"><option value="">Semua</option><option v-for="n in 4" :key="n">{{n}}</option></select></label></template>
<label>Kategori<select v-app-select v-model="q.category" @change="search"><option value="">Semua kategori</option><option v-for="t in categories" :key="t.id">{{t.name}}</option></select></label>
<label v-if="!student">Status<select v-app-select v-model="q.status" @change="search"><option value="">Semua</option><option v-for="(label,k) in states" :key="k" :value="k">{{label}}</option></select></label>
</div>
<div v-if="student&&word&&!q.search&&recent.length" class="actions">Terakhir dibuka
<button v-for="s in recent" :key="s" @click="find(s)">{{s}}</button><button @click="clearHistory()">Hapus riwayat</button></div>
<template v-if="!student">
<div class="actions"><button class="sun" @click="draft={kind:q.kind==='word'?'id':q.kind,category:q.category,level:word?'':'1'}">Tambah {{word?'kata':'rumus'}}</button>
<button @click="call('template')">Unduh template</button>
<button @click="call('export',{...q,batch:Math.floor(q.page*12/200)})">Ekspor XLSX · bagian {{1+Math.floor(q.page*12/200)}}</button>
<label>Impor XLSX<AppFileField accept=".xlsx" :disabled="busy" @change="file"/></label></div>
<div v-if="preview.length"><details v-for="x in preview" :key="x.title+x.category"><summary>{{x.title}} · {{x.category}}</summary><Entry :row="x"/></details><button @click="change('save',{rows:preview})">Impor {{preview.length}} draf</button><button @click="preview=[]">Batal</button></div>
<details v-if="admin"><summary>Kelola kategori</summary>
<div class="actions"><button @click="resetCat()">Kategori baru</button><button v-for="t in categories" :key="t.id" @click="resetCat(t)">{{t.name}}</button></div>
<form class="mt-3 grid gap-3 sm:grid-cols-2" @submit.prevent="change('category',cat)">
<label v-if="word">Bahasa kategori<select v-app-select v-model="cat.kind" :disabled="!!cat.id" @change="cat.subject=cat.kind==='id'?'PPU':'LBE'"><option value="id">Indonesia</option><option value="en">Inggris</option></select></label>
<label>Nama kategori<input v-model.trim="cat.name" required></label>
<label>Subtes<select v-app-select v-model="cat.subject"><option v-for="c in cat.kind==='formula'?['PK','PM','PU']:cat.kind==='id'?['PPU','PBM','LIP']:['LBE']" :key="c">{{c}}</option></select></label>
<label>Nama topik Quiz Kilat<input v-model.trim="cat.quiz"></label>
<div class="actions"><button>Simpan kategori</button><button v-if="cat.id" type="button" @click="change('drop_category',{id:cat.id})">Hapus kategori</button></div>
</form></details>
</template>
</section>
<div v-if="!data.rows.length" class="learning-card">Belum ada materi yang sesuai. Coba kata lain atau pilih semua kategori.</div>
<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
<article v-for="row in data.rows" :key="row.id" class="learning-card flex flex-col items-start gap-2">
<small class="font-bold text-blue-800">{{row.subject}} · {{row.category}} {{student?'':' · '+states[row.status]}} {{row.reports?' · Ada laporan':''}}</small>
<h2>{{row.title}}</h2>
<p v-if="row.notation" class="rounded-lg bg-amber-100 px-3 py-2 font-serif text-xl"><RichText :text="row.notation" math/></p>
<p class="mb-2 line-clamp-3">{{row.meaning}}</p>
<button class="mt-auto" :aria-label="'Buka '+row.title" @click="open(row)">Lihat contoh</button>
</article></div>
<div class="actions" v-if="q.page||data.more"><button :disabled="!q.page" @click="load(q.page-1)">Sebelumnya</button>{{q.page+1}}<button :disabled="!data.more" @click="load(q.page+1)">Berikutnya</button></div>
</template>
</template>
