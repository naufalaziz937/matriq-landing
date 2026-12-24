<script setup>
import { Trophy } from "lucide-vue-next"
import KilatPrompt from "~/components/quiz/KilatPrompt.vue"
import RichText from '~/components/practice/RichText.vue'
import { describeAnswer } from '~/utils/response'
const props=defineProps({room:Object})
const order=computed(()=>[...props.room.players].sort((a,b)=>a.place-b.place))
const own=computed(()=>order.value.find(x=>x.id===props.room.me))
const text=(q,v)=>v&&q.question_type&&q.question_type!=="multiple_choice"?describeAnswer(q,v):q.options?.find(o=>o.key===v)?.text || v?.split('|').join(' · ') || 'Dilewati'
</script>
<template>
  <section class="learning-card">
    <h2 class="flex items-center gap-2"><Trophy color="#b55704"/> Hasil pertandingan</h2>
    <div class="podium" aria-label="Podium">
      <div v-for="p in order.filter(x=>x.place<=3)" :key="p.id" :data-rank="p.place">
        <img v-if="p.avatar" :src="p.avatar" alt="" width="40" height="40"/>
        <b>{{p.name}}</b><span>{{p.hits}} benar</span><strong>{{p.place}}</strong>
      </div>
    </div>
    <p>Peringkatmu {{own.place}} dari {{order.length}}. {{own.hits===room.config.count?'Semua jawabanmu tepat.':'Periksa lagi '+(own.wrong+own.blank)+' soal di '+room.title+'.'}}</p>
    <p class="mt-2 font-bold text-blue-900">{{own.hits}} benar · {{own.wrong}} salah · {{own.blank}} kosong · {{own.accuracy}}% · {{(own.ms/1000).toFixed(3)}} detik</p>
    <div class="mt-4 divide-y">
      <article v-for="p in order" :key="p.id" class="py-3" :class="{'bg-blue-50':p.id===room.me}">
        <div class="flex items-center gap-2"><strong>#{{p.place}}</strong>
          <img v-if="p.avatar" :src="p.avatar" width="28" height="28" alt=""/>
          <b>{{p.name}} {{p.id===room.me?'(kamu)':''}}</b>
          <span v-if="p.left">Keluar</span>
        </div>
        <div class="flex flex-wrap gap-x-3 text-sm">
          <span>{{p.hits}} benar</span><span>{{p.wrong}} salah</span><span>{{p.blank}} kosong</span>
          <span>Akurasi {{p.accuracy}}%</span><span>{{(p.ms/1000).toFixed(3)}} detik</span>
        </div>
      </article>
    </div>
    <p class="text-sm">Akurasi dihitung dari semua soal. Waktu untuk pemain yang menyisakan soal kosong dihitung penuh.</p>
    <h2 class="mt-6">Review jawabanmu</h2>
    <details v-for="(q,i) in room.cards" :key="i" class="border-b py-2">
      <summary class="cursor-pointer py-2 font-bold" :class="q.correct?'text-green-800':'text-orange-900'">Soal {{i+1}} · {{q.correct?'Benar':q.correct===false?'Salah':'Dilewati'}}</summary>
      <img v-if="q.media" :src="q.media" alt="Gambar soal"/>
      <RichText v-if="q.type==='practice'&&q.q.split('\n')[1]?.split(' / ').length!==3" :text="q.q"/>
      <KilatPrompt v-else :text="q.q" review/>
      <p>Jawabanmu · <RichText :text="text(q,room.inputs[i])"/></p>
      <p class="font-bold">Kunci · <RichText :text="text(q,q.key)"/></p>
      <p class="whitespace-pre-wrap"><RichText :text="q.why"/></p>
      <img v-if="q.solution" :src="q.solution" alt="Pembahasan"/>
    </details>
  </section>
</template>
<style scoped>
.podium{display:flex;align-items:flex-end;justify-content:center;text-align:center;gap:4px;flex-wrap:wrap;margin:24px auto}
.podium div{flex:1 1 68px;max-width:160px;display:grid;justify-items:center;font-size:14px;min-width:0}
.podium strong{display:block;background:#ffcf40;width:100%;font-size:26px;border:2px solid #173265;border-radius:12px 12px 0 0;height:88px;margin-top:6px}
[data-rank="2"] strong{background:#c7e1ff;height:66px}
[data-rank="3"] strong{background:#ffa767;height:48px}
img[width]{aspect-ratio:1;object-fit:cover;border-radius:100%}
</style>
