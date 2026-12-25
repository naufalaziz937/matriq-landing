<script setup>
import {Flag,LayoutGrid,Clock3} from 'lucide-vue-next'
import Answer from './Answer.vue'
import RichText from './RichText.vue'
import SaveItem from '~/components/SaveItem.vue'
import {useUserPracticeStore} from '~/stores/api/userPractice'
import {useAuthStore} from '~/stores/api/auth'
import {subjectNames} from '~/utils/curriculum'
import Aids from './Aids.vue'
import { usePracticeExit } from '~/composables/usePracticeExit'
import {useMediaQuery} from '@vueuse/core'
import { studyKey } from '~/utils/studyKeys'
const wide=useMediaQuery('(min-width:1000px)')
const shortcuts=useState('study-keys', () => true)
const props=defineProps({time:String})
const emit=defineEmits(['finish'])
const store=useUserPracticeStore(),auth=useAuthStore()
const session=store.currentSession,questions=session.questions
const key='practice:'+auth.user.user_id+':'+session.session_id
const idx=computed(()=>store.currentQuestionIndex),q=computed(()=>questions[idx.value])
const panel=ref(),size=ref(17),flags=ref({}),pending=ref({}),drafts=ref({}),saving=ref(false),problem=ref(''),heading=ref()
const total=computed(()=>questions.filter(v=>v.answered).length)
const waiting=computed(()=>Object.keys(pending.value).length)
usePracticeExit(()=>session.status==='in_progress'&&!store.sessionResult,sync)
const current=computed(()=>drafts.value[q.value.question_id]??q.value.selected_answer??'')
let timer,disposed=false
function persist(){
 try{localStorage.setItem(key,JSON.stringify({flags:flags.value,pending:pending.value,drafts:drafts.value,index:idx.value,size:size.value}))}
 catch{problem.value='Penyimpanan perangkat penuh. Pastikan jawaban tersinkron sebelum keluar.'}
}
function update(value){
 const item=q.value,id=item.question_id
 drafts.value[id]=value
 const incomplete=item.question_type==='matrix'&&value.includes('-')
 if(!incomplete)pending.value[id]=value.trim()
 persist()
 clearTimeout(timer)
 if(item.question_type==='short')timer=setTimeout(sync,420)
 else sync()
}
async function sync(){
 if(saving.value||disposed)return
 saving.value=true;problem.value=''
 try{
 for(const id of Object.keys(pending.value)){
 const value=pending.value[id],item=questions.find(x=>String(x.question_id)===id)
 if(!item||disposed)continue
 const ok=await store.submitAnswer(session.session_id,item.question_id,value)
 if(!ok){problem.value=store.error||'Belum tersimpan. Coba lagi saat terhubung.';return}
 item.answered=!!value;item.selected_answer=value
 if(pending.value[id]===value){delete pending.value[id];delete drafts.value[id]}
 persist()
 }
 }finally{saving.value=false}
 if(waiting.value&&!disposed)timer=setTimeout(sync,0)
}
function jump(i){
 if(i<0||i>=questions.length)return
 panel.value?.close?.()
 store.currentQuestionIndex=i
 persist()
 nextTick(()=>heading.value?.focus())
}
function navigate(e){
 const key=studyKey(e)
 if(!key||!q.value||store.isCompleting||e.target.closest?.('button')||session.status!=='in_progress')return
 if(key==='ArrowRight'||key==='ArrowLeft')jump(idx.value+(key==='ArrowRight'?1:-1))
 else if(key==='Enter'&&q.value.answered&&!saving.value&&!problem.value&&!waiting.value&&!drafts.value[q.value.question_id])jump(idx.value+1)
 else if(/^[A-E]$/.test(key)&&!['short','matrix'].includes(q.value.question_type)&&q.value.options.some(o=>o.key===key)){
   if(q.value.question_type==='multi'){
     update([...'ABCDE'].filter(c=>c===key?!current.value.includes(c):current.value.includes(c)).join(''))
   }else if(current.value!==key)update(key)
 }else return
 e.preventDefault()
}
async function finish(){
 if(saving.value)return
 await sync()
 if(waiting.value||problem.value)return
 if(questions.some(item=>item.question_type==='matrix'&&drafts.value[item.question_id]?.includes('-'))){problem.value='Lengkapi baris matriks yang masih kosong atau hapus jawaban sementara.';return}
 panel.value?.close?.()
 emit('finish')
}
onMounted(()=>{
 try{
 const saved=JSON.parse(localStorage.getItem(key)||'{}')
 flags.value=saved.flags||{};pending.value=saved.pending||{};drafts.value=saved.drafts||{}
 size.value=saved.size||17
 if(questions[saved.index])store.currentQuestionIndex=saved.index
 }catch{}
 window.addEventListener('online',sync)
 window.addEventListener('keydown',navigate)
 if(waiting.value)sync()
})
onBeforeUnmount(()=>{
 window.removeEventListener('keydown',navigate)
 disposed=true;clearTimeout(timer);window.removeEventListener('online',sync)
 if(session.status==='completed')localStorage.removeItem(key)
})
</script>
<template>
<div class="desk" data-focus-session>
<header>
<NuxtLink to="/practice">← Keluar</NuxtLink>
<b class="title">{{subjectNames[session.subtest]||session.subtest}}</b>
<strong class="clock"><Clock3 :size="18"/>{{time}}</strong>
<b>{{idx+1}} / {{questions.length}}</b>
<label> Aa <select v-app-select v-model="size" aria-label="Ukuran teks" @change="persist"><option v-for="n in [15,17,20,23]" :key="n" :value="n">{{n}}</option></select></label>
<progress :value="total" :max="questions.length" aria-label="Soal terjawab"/>
</header>
<div class="desk-body">
<component :is="wide?'aside':'dialog'" ref="panel" class="numbers" aria-label="Daftar soal">
<button class="mobile" @click="panel.close()">Tutup daftar</button>
<h2>Daftar soal</h2><p>{{total}} dari {{questions.length}} terjawab</p>
<nav><button v-for="(v,i) in questions" :key="v.question_id" :class="{done:v.answered,marked:flags[v.question_id],active:idx===i}" :aria-current="idx===i?'step':undefined" :aria-label="'Soal '+(i+1)+(flags[v.question_id]?', ditandai':'')+(v.answered?', terjawab':', kosong')" @click="jump(i)">{{i+1}}</button></nav>
<p class="text-sm">Biru terjawab · Putih kosong · Kuning ditandai</p>
<button class="submit" :disabled="saving||store.isCompleting" @click="finish">Kumpulkan</button>
</component>
<article :style="{fontSize:size+'px'}">
<div class="toolbar">
<button v-if="!wide" class="mobile" @click="panel.showModal()"><LayoutGrid :size="18"/>Daftar soal</button>
<button :aria-pressed="!!flags[q.question_id]" @click="flags[q.question_id]=!flags[q.question_id];persist()"><Flag :size="17"/>{{flags[q.question_id]?'Ditandai':'Tandai'}}</button>
<SaveItem kind="practice" :item="q.question_id"/>
<Aids v-if="session.aids!==false" :subject="session.subtest||q.subtest" :storage-key="key+':pad:'+q.question_id"/>
</div>
<h2 ref="heading" tabindex="-1">Soal {{idx+1}} · {{q.category||session.subtest}}</h2>
<small v-if="shortcuts" class="hidden md:block">← → pindah soal · <template v-if="!['short','matrix'].includes(q.question_type)">A–E pilih jawaban · </template>Enter lanjut setelah tersimpan</small>
<RichText :text="q.question"/>
<img v-if="q.question_image_url" :src="q.question_image_url" alt="Gambar soal" class="my-4 max-h-96 object-contain">
<Answer :key="q.question_id" :model-value="current" :options="q.options" :kind="q.question_type" @update:model-value="update"/>
<p v-if="['matrix','multi'].includes(q.question_type)" class="text-sm">Nilai benar jika seluruh jawaban tepat.</p>
<button v-if="current" class="text-sm" @click="update('')">Hapus jawaban</button>
<p role="status" class="my-3 min-h-6 text-sm font-bold text-blue-800">{{problem|| (saving||waiting?'Menunggu sinkronisasi':q.question_type==='matrix' && current?.includes('-')?'Lengkapi pernyataan':q.answered?'Jawaban tersimpan':'')}}</p>
<button v-if="problem" @click="sync">Coba lagi</button>
<footer><button :disabled="idx===0" @click="jump(idx-1)">Sebelumnya</button>
<button v-if="idx+1<questions.length" class="next" @click="jump(idx+1)">Berikutnya →</button>
<button v-else class="submit" :disabled="saving||store.isCompleting" @click="finish">Selesaikan latihan</button></footer>
</article></div>
</div>
</template>
<style scoped>
.desk{color:#142c51;min-width:0;padding-bottom:5rem}
header,.numbers,article{border:var(--ink-line);box-shadow:var(--press-shadow);border-radius:1rem;background:white;padding:clamp(.75rem,2vw,1.4rem);min-width:0}
header,.toolbar,footer,.clock{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;font-weight:750}
header{background:#e5efff;justify-content:space-between;position:relative}
.clock{background:#ffda55;border:var(--ink-line);border-radius:.8rem;padding:.5rem;font-variant-numeric:tabular-nums}
progress{width:100%;height:.65rem;accent-color:#1d4ed8}
.desk-body{margin-top:1rem;display:grid;grid-template-columns:15rem minmax(0,1fr);gap:1rem;align-items:start}
.numbers{display:grid;gap:1rem;width:100%;position:sticky;top:1rem;margin:0;max-height:85dvh;overflow:auto;color:inherit}
nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(42px,1fr));gap:.45rem}
h2{font-weight:850;font-size:1.08em;margin-block:.8rem;overflow-wrap:anywhere}
button,.toolbar :deep(button),header a,header select{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;padding:.55rem;border:1px solid #8394b2;border-radius:.65rem;background:white;min-height:44px;font-size:.9rem;font-weight:750}
.done,.next{color:white;background:#1d4ed8}.active{outline:3px solid #ed7820;outline-offset:1px}
.marked,.submit,[aria-pressed=true]{color:#142c51;background:#ffda55;border:var(--ink-line)}
button:disabled{opacity:.6}.mobile{display:none}
footer{justify-content:space-between;position:sticky;bottom:.5rem;background:white;border-top:2px solid #bcd4fa;padding:.6rem 0;z-index:5}
@media(min-width:1000px){.clock{position:absolute;left:50%;transform:translateX(-50%);top:1rem}.title{margin-right:auto;max-width:30%}}
@media(max-width:999px){.desk-body{display:block}.numbers:not([open]){display:none}.mobile{display:inline-flex}.numbers[open]{position:fixed;inset:auto 0 0;max-width:100%;max-height:76dvh}.numbers::backdrop{background:#132e5466}.title{order:2;width:100%}footer{bottom:5rem}footer button{flex:1}header{font-size:.87rem}.desk{padding-bottom:9rem}}
.desk progress{appearance:none;background:#c4d9ff;border-radius:1rem;overflow:hidden}
.desk progress::-webkit-progress-bar{background:#c4d9ff}
.desk progress::-webkit-progress-value{background:#1d4ed8}
footer{padding-right:3.5rem}
@media(max-width:1023px){footer{bottom:calc(5rem + env(safe-area-inset-bottom));padding-right:3.5rem;flex-wrap:nowrap;gap:.25rem}footer button{font-size:.78rem;padding:.4rem}}
</style>
