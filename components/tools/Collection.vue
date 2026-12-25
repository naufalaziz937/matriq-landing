<script setup>
import Answer from '~/components/practice/Answer.vue'
import {describeAnswer} from '~/utils/response'
import Scratchpad from '~/components/Scratchpad.vue'
import {usePlanning} from '~/composables/usePlanning'
import KilatCard from '~/components/quiz/KilatCard.vue'
import KilatPrompt from '~/components/quiz/KilatPrompt.vue'
const {call,error,busy}=usePlanning('saved')
const labels={'':'Semua',practice:'Soal',quiz:'Quiz',formula:'Rumus',word:'Kamus'}
const q=reactive({kind:'',subject:'',category:'',search:'',sort:'new',page:0})
const data=ref(),selected=ref(),card=ref(),result=ref(),input=ref('')
let timer,queued=false
const link=useListQuery({type:listChoice(Object.keys(labels)),subject:listSubject(),category:listText,search:listText,sort:listChoice(['newest','oldest','name_asc'],'newest'),page:listNumber()},
 ()=>({...q,type:q.kind,sort:({new:'newest',old:'oldest',title:'name_asc'})[q.sort],page:q.page+1}),restore,{keep:['tab']})
function restore(s){
 Object.assign(q,{kind:s.type,subject:s.subject,category:s.category,search:s.search,sort:({newest:'new',oldest:'old',name_asc:'title'})[s.sort]})
 card.value=null;load(s.page-1,true)
}
async function load(page=0,replace=false){
 clearTimeout(timer)
 q.page=page;link.write(replace)
 if(busy.value){queued=true;return}
 const res=await call('list',{...q})
 if(queued){queued=false;return load(q.page)}
 if(res)data.value=res
}
function filter(k){q.kind=k;q.subject='';q.category='';load()}
function search(){clearTimeout(timer);timer=setTimeout(()=>load(0,true),300)}
const id=x=>({kind:x.kind,ref:x.ref})
async function remove(x){
 if(await call('remove',id(x))===false)load(q.page&&data.value.rows.length===1?q.page-1:q.page)
}
async function drill(x){
 const res=await call('drill',id(x))
 if(!res)return
 selected.value=x;card.value=res;result.value=null;input.value=''
}
async function answer(v){
 if(result.value||busy.value)return
 input.value=v
 result.value=await call('check',{...id(selected.value),input:v})
}
onMounted(()=>restore(link.init()))
onUnmounted(()=>clearTimeout(timer))
</script>
<template>
<MatriqLoader v-if="busy"/>
<p v-if="error" role="alert">{{error}} <button @click="card=null;load()">Kembali ke koleksi</button></p>
<section v-if="card" class="learning-card space-y-4">
<Scratchpad/>
<div class="actions"><button @click="card=null">Kembali ke koleksi</button><strong>{{selected.subject}} · {{selected.category}}</strong></div>
<template v-if="selected.kind==='practice'">
<KilatPrompt :text="card.q"/><img v-if="card.media" :src="card.media" alt="Gambar soal" class="max-h-72"/>
<Answer v-model="input" :options="card.options" :kind="card.question_type" :locked="busy||!!result"/><button v-if="!result" class="primary" :disabled="busy||!input" @click="answer(input)">Periksa jawaban</button>
</template>
<KilatCard v-else :key="selected.ref" :card="card" :locked="busy||!!result" @answer="answer" @flip="answer('')"/>
<div v-if="result" class="space-y-3 rounded-xl bg-blue-50 p-4" role="status">
<h2>{{result.correct===null?'Balik kartu':result.correct?'Benar':'Coba periksa lagi'}}</h2>
<p v-if="input">Jawabanmu · {{input}}</p><strong>Kunci · {{describeAnswer(card,result.key)}}</strong><p>{{result.why}}</p>
<img v-if="result.solution" :src="result.solution" alt="Pembahasan"/>
<button @click="card=null">Pilih soal lain</button></div>
</section>
<template v-else-if="data">
<section class="learning-card space-y-4">
<div class="actions"><button v-for="(label,k) in labels" :key="k" :class="{sun:q.kind===k}" @click="filter(k)">{{label}}</button></div>
<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
<label>Cari di koleksi<input v-model="q.search" type="search" @input="search"></label>
<label>Subtes<select v-app-select v-model="q.subject" @change="q.category='';load()"><option value="">Semua</option><option v-for="s in data.subjects" :key="s">{{s}}</option></select></label>
<label>Kategori<select v-app-select v-model="q.category" @change="load()"><option value="">Semua</option><option v-for="c in data.categories" :key="c">{{c}}</option></select></label>
<label>Urutan<select v-app-select v-model="q.sort" @change="load()"><option value="new">Terbaru</option><option value="old">Terlama</option><option value="title">A–Z</option></select></label>
</div></section>
<p v-if="!data.rows.length" class="learning-card">Belum ada hasil. Materi yang diarsipkan tidak muncul di koleksi.</p>
<article v-for="x in data.rows.slice(0,12)" :key="x.kind+x.ref" class="learning-card space-y-3">
<small>{{labels[x.kind]}} · {{x.subject}} · {{x.category}}</small><p class="line-clamp-3 font-bold">{{x.title}}</p>
<div class="actions">
<NuxtLink v-if="['word','formula'].includes(x.kind)" :to="{path:'/tools',query:{tab:x.kind,id:x.ref}}">Buka materi</NuxtLink>
<button v-else-if="x.ready" class="sun" @click="drill(x)">Latihan ulang</button>
<span v-else>Selesaikan sesi dahulu.</span>
<button :disabled="busy" @click="remove(x)">Hapus dari koleksi</button>
</div></article>
<div class="actions" v-if="q.page||data.rows.length>12"><button :disabled="!q.page" @click="load(q.page-1)">Sebelumnya</button>{{q.page+1}}<button :disabled="data.rows.length<=12" @click="load(q.page+1)">Berikutnya</button></div>
</template>
</template>
