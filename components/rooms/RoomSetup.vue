<script setup>
import { Zap, BookOpen } from 'lucide-vue-next'
const props=defineProps({materials:Array,config:Object,busy:Boolean})
defineEmits(['save','close'])
const mode=ref(props.config?.mode || (useRoute().query.mode==='practice'?'practice':'quiz'))
const source=ref(props.config?.source),difficulty=ref(props.config?.difficulty)
const subject=ref(props.materials.find(x=>x.mode===mode.value && x.source===source.value)?.subject)
const count=ref(props.config?.count||5),seconds=ref(props.config?.seconds)
const list=computed(()=>props.materials.filter(x=>x.mode===mode.value))
const topics=computed(()=>list.value.filter(x=>x.subject===subject.value))
const choices=computed(()=>[...new Map(topics.value.map(x=>[x.source,x])).values()])
const levels=computed(()=>topics.value.filter(x=>x.source===source.value))
const current=computed(()=>levels.value.find(x=>x.difficulty===difficulty.value))
const limit=computed(()=>Math.min(20,current.value?.available||0))
const quiz=computed(()=>mode.value==='quiz')
watch(mode,()=>{seconds.value=quiz.value?60:600;source.value=null;count.value=5})
watchEffect(()=>{
  if(!list.value.some(x=>x.subject===subject.value))subject.value=list.value[0]?.subject
  if(!choices.value.some(x=>x.source===source.value))source.value=choices.value[0]?.source
  if(!levels.value.some(x=>x.difficulty===difficulty.value))difficulty.value=levels.value[0]?.difficulty
  if(!seconds.value)seconds.value=quiz.value?60:600
})
watch(limit,n=>{if(n)count.value=Math.min(count.value||5,n)},{immediate:true})
</script>
<template>
  <form class="space-y-4" @submit.prevent="$emit('save',{mode,source,difficulty,count,seconds})">
    <div class="grid grid-cols-2 gap-2">
      <button type="button" :aria-pressed="quiz" @click="mode='quiz'"><Zap :size="18"/> Quiz Kilat</button>
      <button type="button" :aria-pressed="!quiz" @click="mode='practice'"><BookOpen :size="18"/> Practice</button>
    </div>
    <p>{{quiz?'Jawab kartu berurutan. Setiap pilihan langsung terkunci.':'Kamu bisa melompati soal. Kunci setiap jawaban setelah yakin.'}}</p>
    <template v-if="current">
      <label>Subtes<select v-app-select v-model="subject"><option v-for="s in [...new Set(list.map(x=>x.subject))]" :key="s">{{s}}</option></select></label>
      <label>{{quiz?'Paket Quiz Kilat':'Kategori'}}<select v-app-select v-model="source"><option v-for="x in choices" :key="x.source" :value="x.source">{{quiz?x.topic+' · ':''}}{{x.title}}</option></select></label>
      <label v-if="!quiz">Tingkat kesulitan<select v-app-select v-model="difficulty"><option v-for="l in levels" :key="l.difficulty" :value="l.difficulty">Level {{l.difficulty}} · {{l.available}} soal</option></select></label>
      <div class="grid grid-cols-2 gap-3">
        <label>Jumlah soal<input v-model.number="count" type="number" min="1" :max="limit" required /></label>
        <label>Durasi<select v-app-select v-model="seconds"><option v-for="s in quiz?[10,30,60,90,120,180,300]:[60,300,600,900,1800,2700,3600]" :key="s" :value="s">{{s%60?s+' detik':s/60+' menit'}}</option></select></label>
      </div>
      <p>{{limit===1?'Tersedia 1 soal.':'Pilih hingga '+limit+' dari '+current.available+' soal.'}}</p>
      <button class="main-action w-full" :disabled="busy">{{config?'Simpan pengaturan':'Buat ruang'}}</button>
    </template>
    <p v-else>Belum ada soal aktif untuk mode ini.</p>
    <button v-if="config" type="button" @click="$emit('close')">Batal</button>
  </form>
</template>
