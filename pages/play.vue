<script setup>
import Answer from '~/components/practice/Answer.vue'
import RichText from '~/components/practice/RichText.vue'
import Aids from '~/components/practice/Aids.vue'
import {Copy,Share2,Users,Clock3,Check,Settings2} from 'lucide-vue-next'
import {useRoom} from '~/composables/useRoom'
import RoomSetup from '~/components/rooms/RoomSetup.vue'
import RoomResults from '~/components/rooms/RoomResults.vue'
import KilatCard from '~/components/quiz/KilatCard.vue'
import KilatPrompt from '~/components/quiz/KilatPrompt.vue'
import MatriqLoader from '~/components/MatriqLoader.vue'
definePageMeta({layout:'default'})
const {room,catalog,code,clock,mine,host,phase,busy,error,notice,reconnect,act,load}=useRoom()
const editing=ref(false), index=ref(0), drafts=ref({}), fallback=ref(''), confirm=ref('')
const quiz=computed(()=>room.value?.config.mode==='quiz')
const card=computed(()=>room.value?.cards?.[index.value])
const previous=shallowRef()
const draftKey=computed(()=>room.value&&'match:'+room.value.me+':'+room.value.code+':'+room.value.round)
const selected=computed({
 get:()=>drafts.value[index.value]||'',
 set:value=>{
   drafts.value[index.value]=value
   try{sessionStorage.setItem(draftKey.value,JSON.stringify(drafts.value))}catch{}
 }
})
const valid=computed(()=>selected.value.trim() && !(card.value?.question_type==='matrix'&&selected.value.includes('-')))
watch(draftKey,key=>{
 index.value=0
 drafts.value={}
 if(key)try{drafts.value=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{}
})
watch(room,(next,old)=>{
 if(!next){previous.value=null;return}
 if(old?.phase==='done'&&next.phase==='lobby')previous.value=old
 if(next.phase==='done')try{sessionStorage.removeItem(draftKey.value)}catch{}
})
const countdown=computed(()=>Math.max(0,Math.ceil((room.value?.start-clock.value)/1000)))
const remaining=computed(()=>Math.max(0,Math.ceil((room.value?.end-clock.value)/1000)))
const format=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const blocked=computed(()=>busy.value||reconnect.value||!remaining.value||!!confirm.value)
const link=computed(()=>room.value?location.origin+'/play?room='+room.value.code:'')
const ranking="Jawaban benar terbanyak menang. Jika sama, waktu lebih singkat lalu jumlah salah lebih sedikit menentukan peringkat. Jika semuanya sama, hasilnya seri. Soal kosong membuat waktu dihitung penuh."
watch(()=>[room.value?.round,phase.value,room.value?.host].join('/'),()=>{
 editing.value=false;confirm.value='';fallback.value=''
})
watch(()=>JSON.stringify(room.value?.inputs),()=>{
 const next=room.value?.inputs?.indexOf(null)
 if(next>=0 && (quiz.value||room.value.inputs[index.value]!=null)) index.value=next
})
async function invite(share){
 const value=share?link.value:room.value.code
 fallback.value=''
 try{
  if(share && navigator.share){await navigator.share({title:'Main bersama di MatrIQ',url:value});return}
  await navigator.clipboard.writeText(value)
  notice.value=share?'Tautan tersalin.':'Kode tersalin.'
 }catch(e){if(e.name!=='AbortError')fallback.value=value}
}
async function join(value){code.value=value;await act('join')}
async function answer(value){
 if(blocked.value||!card.value)return
 await act('answer',{answer:value,index:index.value})
}
async function proceed(){
 const op=confirm.value;confirm.value=''
 await act(op)
}
</script>
<template>
 <main class="room-page learning-page mx-auto min-w-0" :data-focus-session="phase==='play' ? '' : null">
   <header class="flex items-center justify-between gap-2">
     <h1>{{!room?'Main bersama':phase==='lobby'?'Lobi permainan':room.title}}</h1>
     <MatriqLoader v-if="busy" size="small"/>
     <span v-else-if="room" class="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-bold"><Users :size="18"/>{{room.players.length}}/5</span>
   </header>
   <p v-if="error" role="alert" class="font-bold text-red-800">{{error}} <button v-if="!catalog" @click="load">Coba lagi</button></p>
   <p v-if="reconnect" role="status" class="bg-amber-100 p-2">Menyambung ulang. Periksa progres setelah terhubung.</p>
   <p v-else-if="notice" role="status" class="text-blue-800 font-bold">{{notice}}</p>
   <MatriqSkeleton v-if="!room && !catalog && !error" shape="cards" :rows="2"/>
   <template v-if="!room && catalog">
    <div class="grid gap-5 lg:grid-cols-2 items-start">
     <section class="learning-card lg:order-2">
       <img class="float-right" src="/mascot/senang.svg" width="75" height="75" alt=""/>
       <h2>Gabung dengan teman</h2>
       <p>Minta kode ruang dari host.</p>
       <form class="flex gap-2 clear-both pt-3" @submit.prevent="join(code)">
        <input v-model.trim="code" class="uppercase" required maxlength="10" aria-label="Kode ruang" placeholder="Kode ruang" autocomplete="off"/>
        <button class="main-action shrink-0" :disabled="busy">Gabung</button>
       </form>
       <div v-if="catalog.recent.length" class="mt-4">
        <h3>Ruang terakhir</h3>
        <button v-for="id in catalog.recent" :key="id" @click="join(id)">Lanjut {{id}}</button>
       </div>
       <details class="mt-4"><summary>Aturan pertandingan</summary>{{ranking}} Kamu bisa meraih pencapaian Lima tepat satu kali.</details>
     </section>
     <section class="learning-card">
       <h2>Buat ruang untuk 2–5 pemain</h2>
       <p v-if="$route.query.invite">Ruang khusus bersama @{{ $route.query.invite }}. Undangan akan dikirim saat ruang dibuat.</p>
       <NuxtLink class="font-bold text-blue-800 underline" to="/profile#matches">Riwayat pertandingan</NuxtLink>
       <RoomSetup :materials="catalog.materials" :busy="busy" @save="config=>act('create',{config})"/>
     </section>
    </div>
    <section v-if="catalog.history.length" class="learning-card">
     <h2>Pertandingan terakhir</h2>
     <p v-if="catalog.stats" class="mb-3 text-sm">{{catalog.stats.played}} pertandingan · {{catalog.stats.wins}} kali peringkat pertama dengan jawaban benar · {{catalog.stats.perfect}} kali sempurna</p>
     <p v-for="r in catalog.history" :key="r.code+r.round" class="border-b py-2">
       <b>#{{r.place}} · {{r.title}}</b> · {{r.hits}}/{{r.total}} benar · {{new Date(r.ended).toLocaleDateString('id-ID')}}
     </p>
    </section>
   </template>
   <template v-if="room">
    <template v-if="phase==='lobby'">
      <section class="learning-card space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <code class="mr-auto">{{room.code}}</code>
          <button @click="invite(false)"><Copy :size="16"/>Salin kode</button>
          <button class="main-action" @click="invite(true)"><Share2 :size="16"/>Undang teman</button>
        </div>
        <input v-if="fallback" :value="fallback" readonly aria-label="Salin manual" @focus="$event.target.select()"/>
        <h2>{{room.title}}</h2>
        <p>{{quiz?'Quiz Kilat':'Practice · Level '+room.config.difficulty}} · {{room.subject}} · {{room.config.count}} soal · {{format(room.config.seconds)}}</p>
        <button v-if="host&&!editing" @click="editing=true"><Settings2 :size="16"/>Ubah pengaturan</button>
        <RoomSetup v-if="editing&&catalog" :config="room.config" :materials="catalog.materials" :busy="busy" @close="editing=false" @save="config=>act('configure',{config})"/>
      </section>
      <section class="learning-card">
        <details v-if="previous" class="mb-4"><summary>Hasil babak sebelumnya</summary><RoomResults :room="previous"/></details>
        <h2>Pemain {{room.players.length===5?'· Ruang penuh':''}}</h2>
        <TransitionGroup name="roster" tag="ul">
         <li v-for="p in room.players" :key="p.id" class="flex flex-wrap items-center gap-2 border-b py-3">
           <img v-if="p.avatar" :src="p.avatar" class="size-10 rounded-full object-cover" alt=""/>
           <b v-else class="initial">{{p.name[0]}}</b>
           <strong class="mr-auto">{{p.name}} {{p.id===room.me?'(kamu)':''}}</strong>
           <span :class="{'text-green-800':p.ready}">{{p.id===room.host?'Host':p.ready?'Siap':'Belum siap'}}</span>
           <button v-if="host&&p.id!==room.me" :disabled="busy" @click="act('kick',{target:p.id})">Keluarkan</button>
         </li>
        </TransitionGroup>
        <p class="my-4 text-sm">{{ranking}}</p>
        <button v-if="host" class="main-action w-full" :disabled="busy||editing||room.players.length<2||room.players.some(p=>p.id!==room.host&&!p.ready)" @click="act('start')">Mulai pertandingan</button>
        <button v-else class="main-action w-full" :disabled="busy" @click="act('ready',{ready:!mine.ready})"><Check :size="19"/>{{mine.ready?'Batalkan kesiapan':'Saya siap'}}</button>
      </section>
    </template>
    <template v-if="phase==='play'">
      <section v-if="countdown>0||!room.cards" class="learning-card text-center py-16">
       <h2>Pertandingan segera dimulai</h2>
       <strong v-if="countdown" :key="countdown" class="countdown">{{countdown}}</strong>
       <MatriqLoader v-else/>
      </section>
      <template v-else>
       <div class="score-strip flex flex-wrap justify-between items-center gap-2">
        <Aids v-if="!quiz&&!mine.finished" :subject="room.subject" :storage-key="draftKey+':pad:'+index"/>
        <b>{{mine.answered}}/{{room.config.count}} terjawab</b>
        <strong class="inline-flex items-center gap-2 tabular-nums"><Clock3 :size="18"/>{{format(remaining)}}</strong>
        <details class="w-full text-sm"><summary>{{room.players.filter(p=>p.finished).length}} pemain selesai</summary>
         <p v-for="p in room.players" :key="p.id">{{p.name}} · {{p.left?'Keluar':p.answered+'/'+room.config.count}}</p>
        </details>
       </div>
       <section v-if="mine.finished||!remaining" class="learning-card"><h2>{{remaining?'Jawabanmu sudah tersimpan':'Waktu habis'}}</h2>
        <p>Peringkat dan pembahasan muncul setelah semua pemain selesai atau waktu habis.</p>
       </section>
       <template v-else-if="card">
        <h2>Soal {{index+1}} dari {{room.config.count}}</h2>
        <KilatCard v-if="quiz" :key="room.round+'-'+index" :card="card" :locked="blocked" @answer="answer"/>
        <section v-else class="learning-card space-y-4">
          <nav class="flex gap-2 flex-wrap" aria-label="Navigasi soal">
           <button v-for="(input,i) in room.inputs" :key="i" :disabled="busy" :aria-pressed="index===i" @click="index=i">{{i+1}}<Check v-if="input" :size="14"/></button>
          </nav>
          <img v-if="card.media" :src="card.media" alt="Gambar soal" class="max-h-96 object-contain"/>
          <KilatPrompt v-if="card.q.split('\n')[1]?.split(' / ').length===3" :text="card.q"/>
          <RichText v-else :text="card.q"/>
          <Answer :key="index" :kind="card.question_type||'multiple_choice'" :options="card.options" :locked="blocked||!!room.inputs[index]" :model-value="room.inputs[index]||selected" @update:model-value="selected=$event"/>
          <p v-if="['matrix','multi'].includes(card.question_type)" class="text-sm">Seluruh pilihan harus tepat untuk mendapat satu jawaban benar.</p>
          <button v-if="!room.inputs[index]" class="main-action w-full" :disabled="blocked||!valid" @click="answer(selected)">Kunci jawaban</button>
          <p v-else>Jawaban sudah terkunci.</p>
        </section>
        <button class="finish-room" :disabled="blocked" @click="confirm='finish'">Selesaikan sekarang</button>
       </template>
      </template>
    </template>
    <template v-if="phase==='done'">
      <RoomResults :room="room"/>
      <button v-if="host" class="main-action" :disabled="busy" @click="act('rematch')">Main lagi di ruang ini</button>
      <p v-else>Jika host memilih main lagi, kamu akan kembali ke lobi.</p>
      <NuxtLink :to="quiz?'/quiz':'/practice'" class="font-bold underline">Kembali ke {{quiz?'Quiz Kilat':'Practice'}}</NuxtLink>
    </template>
    <div v-if="confirm" class="learning-card space-y-3" role="alert">
      <p>{{confirm==='finish'?'Tutup jawaban sekarang? Soal kosong tetap dihitung.':confirm==='cancel'?'Tutup ruang untuk semua pemain?':'Keluar dari ruang? Saat pertandingan berlangsung, kamu tidak bisa kembali.'}}</p>
      <button :disabled="busy" @click="proceed">Ya, lanjutkan</button>
      <button @click="confirm=''">Batal</button>
    </div>
    <div v-else class="flex flex-wrap gap-2">
      <button :disabled="busy" @click="confirm='leave'">Keluar ruang</button>
      <button v-if="host&&phase==='lobby'" :disabled="busy" @click="confirm='cancel'">Batalkan ruang</button>
    </div>
   </template>
 </main>
</template>
<style scoped>
.room-page{max-width:960px;color:#18305a;overflow-wrap:anywhere;padding-bottom:124px;display:flex;flex-direction:column;gap:18px}
.room-page h1{font-size:clamp(24px,4vw,34px);font-weight:900;line-height:1.2}
.room-page :deep(h2){font-size:1.2rem;font-weight:850;line-height:1.3;margin-bottom:12px}
.room-page :deep(h3),.room-page :deep(summary){font-weight:800;cursor:pointer}
.room-page :deep(label){display:block;font-weight:700;min-width:0}
.room-page :deep(input),.room-page :deep(select){background:white;width:100%;min-width:0;max-width:100%;min-height:46px;padding:8px;border:2px solid #244274;border-radius:12px;font-weight:500}
.room-page :deep(button){display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;border-radius:12px;border:2px solid #19365e;background:white;padding:8px 12px;font-weight:800;font-size:14px;box-shadow:2px 3px #19365e;transition:transform .13s}
.room-page :deep(button:not(:disabled):active){transform:translate(1px,2px);box-shadow:none}
.room-page :deep(button[aria-pressed=true]){background:#1957c2;color:white}
.room-page :deep(.main-action){background:#ffcf3d;color:#16315b}
.room-page :deep(button:disabled){opacity:.6;box-shadow:none}
.room-page :deep(:focus-visible){outline:3px solid #ea7015;outline-offset:3px}
.room-page :deep(.ut-answer label){display:flex;font-weight:500}
.room-page :deep(.ut-answer label:has(input[type=text])){display:grid}
.room-page :deep(.ut-answer input:not([type=text])){width:1.2rem;min-height:0;padding:0}
.room-page :deep(.ut-answer img){max-width:40%}
.room-page :deep(.app-select-trigger){justify-content:space-between}
.room-page :deep(.app-select-option){display:flex;justify-content:space-between;border:none;box-shadow:none;width:100%}
.room-page :deep(.app-select-option[data-active]){background:#e5efff}
.room-page .finish-room{align-self:flex-start;max-width:calc(100% - 64px)}
.room-page :deep(.deck){width:100%}
.room-page :deep(.stimulus){overflow-x:auto}
.room-page :deep(.learning-card h2),.room-page :deep(.deck h2){white-space:pre-wrap}
.initial{background:#daecff;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;font-weight:900}
.room-page code{color:#134db0;font-size:clamp(19px,4vw,30px);letter-spacing:.08em;font-weight:900;user-select:all}
.score-strip{border-block:2px solid #18305a;padding:12px 0}
.countdown{display:block;font-size:5rem;font-weight:900;color:#1c55ba;animation:count .3s ease-out}
@keyframes count{from{transform:scale(.8)}}
.roster-enter-active,.roster-leave-active{transition:.2s ease-out}
.roster-enter-from,.roster-leave-to{opacity:0;transform:translateY(-6px)}
@media(max-width:480px){.room-page :deep(.learning-card){padding:14px}.room-page :deep(button){padding-inline:9px}}
@media(prefers-reduced-motion:reduce){.room-page :deep(*){animation:none!important;transition:none!important}}
</style>
