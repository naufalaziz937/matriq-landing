<script setup>
import { Download,Share2,X } from 'lucide-vue-next'
import { ink,paper,pen,motif,gold } from './ink'
import { worlds,fmt } from './story'
import {subjectNames} from '~/utils/curriculum'
const props=defineProps({list:Array,initial:String,name:String,period:String})
const emit=defineEmits(['close'])
const dialog=ref(),canvas=ref(),name=ref(false),ratio=ref('story'),error=ref(''),ready=ref(false)
const metrics=props.list.filter(s=>!['guess','hold','intro','end','ranking','tough'].includes(s.key))
const chosen=ref(metrics.filter(s=>!['score','delta','campus','personality','reveal'].includes(s.key)).slice(0,4).map(s=>s.key))
const options=props.list.filter(s=>['personality','reveal'].includes(s.key))
const fallback={theme:'PM',label:'Perjalanan belajarku',value:'Matriq',body:props.period}
const hero=shallowRef(options.find(s=>s.key===props.initial)||options[0]||fallback)
const height=computed(()=>({story:1920,tiktok:1920,feed:1350,square:1080})[ratio.value])
const supported=ref(false)
function draw(){
 if(!ready.value||!canvas.value)return
 const c=canvas.value.getContext('2d')
 const s=hero.value, [deep,accent]=worlds[s.theme]
 const {box,line,type,star,group}=pen(c)
 const H=height.value,small=H<1400
 box(0,0,1080,H,deep)
 group(540,H*.4,0,1,()=>{
   c.globalAlpha=.12
   for(let i=0;i<24;i++)group(0,0,i*Math.PI/12,1,()=>line([0,0,1500,-105,1500,70],accent,0,accent))
 })
 box(45,50,990,H-100,'transparent',54,6,accent)
 type('MATRIQ    /    WRAPPED',540,H*.105,small?60:72,gold,845)
 type(props.period,540,H*.163,small?32:43,paper,865)
 group(540,H*.335,-.1,small?1.09:1.98,()=>motif(c,s.theme,2))
 star(164,H*.3,52,accent);star(890,H*.39,76,gold)
 const title=s.key==='reveal'?s.value:typeof s.value==='number'?fmt(s.value):s.value
 type(title,540,H*.524,small?98:164,accent,875)
 type(s.key==='reveal'?subjectNames[s.value]:s.label,540,H*.595,small?34:48,paper,870)
 const rows=metrics.filter(v=>chosen.value.includes(v.key)&&v.key!==s.key)
 if(rows.length){
   box(98,H*.643,890,H*.22,ink,40,5,ink)
   box(90,H*.633,890,H*.22,paper,40,5,ink)
   rows.forEach((r,i)=>{
     const x=rows.length===1||rows.length===3&&i===2?535:325+i%2*420
     const y=H*(rows.length<3?.74:.69+Math.floor(i/2)*.106)
     type((typeof r.value==='number'?fmt(r.value):r.value)+(r.unit?' '+r.unit:''),x,y-H*.012,small?42:68,deep,375)
     type(r.label,x,y+H*.023,small?24:31,ink,375)
   })
 }else type(s.key==='reveal'?worlds[s.theme][2]:'Cerita belajarku',540,H*.72,small?42:58,paper,870)
 type(name.value?Array.from(props.name||'').slice(0,38).join(''):'MATRIQ',540,H*.91,small?35:49,accent,840)
}
async function save(share){
 error.value=''
 try{
   const blob=await new Promise(resolve=>canvas.value.toBlob(resolve,'image/png'))
   if(!blob)throw Error()
   const file=new File([blob],'matriq-wrapped.png',{type:'image/png'})
   if(share){
     if(!navigator.canShare?.({files:[file]})){error.value='Berbagi berkas tidak tersedia. Unduh PNG untuk membagikannya.';return}
     return await navigator.share({files:[file]})
   }
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download=file.name;a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }catch(e){if(e.name!=='AbortError')error.value='Gambar belum tersimpan. Coba lagi.'}
}
watch([height,name,hero,chosen],draw,{deep:true,flush:'post'})
onMounted(async()=>{
 dialog.value.showModal()
 supported.value=!!navigator.share
 await document.fonts.ready
 ready.value=true; draw()
})
</script>
<template>
<dialog ref="dialog" @close="emit('close')" class="poster" aria-label="Kartu Wrapped" data-lenis-prevent>
  <div class="panel">
   <canvas ref="canvas" aria-label="Pratinjau kartu Matriq" width="1080" :height="height"/>
   <div class="options">
    <header><h2>Kartu Wrapped</h2><button aria-label="Tutup pratinjau" @click="dialog.close()"><X/></button></header>
    <label v-if="options.length>1">Ilustrasi<select v-model="hero" class="block w-full rounded-lg border border-blue-200 p-2"><option v-for="option in options" :key="option.key" :value="option">{{option.label}}</option></select></label>
    <label>Ukuran gambar<select v-app-select v-model="ratio" aria-label="Ukuran gambar"><option value="story">Instagram Story · 9:16</option><option value="tiktok">TikTok · 9:16</option><option value="feed">Instagram Feed · 4:5</option><option value="square">Persegi · 1:1</option></select></label>
    <label><input type="checkbox" v-model="name"> Sertakan nama</label>
    <details><summary>Pilih hingga empat statistik</summary>
    <label v-for="m in metrics.filter(x=>x.key!==hero.key&&!['personality','reveal'].includes(x.key))" :key="m.key"><input v-model="chosen" type="checkbox" :value="m.key" :disabled="chosen.length>=4&&!chosen.includes(m.key)"> {{m.label}}</label></details>
    <p v-if="error" role="alert">{{error}}</p>
    <button class="pill" :disabled="!ready" @click="save(false)"><Download/>Unduh PNG</button>
    <button v-if="supported" class="pill" :disabled="!ready" @click="save(true)"><Share2/>Bagikan</button>
   </div>
  </div>
</dialog>
</template>
<style scoped>
.poster{margin:auto;width:min(890px,96vw);max-height:94dvh;border-radius:1.6rem;background:#fffaf0;color:#111632;overscroll-behavior:contain}
.poster::backdrop{background:#090e2de8}
.panel{display:grid;grid-template-columns:1fr 1fr;gap:2rem;padding:1.5rem}
canvas{display:block;max-width:100%;max-height:82dvh;width:auto;margin:auto;border-radius:1rem}
header{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:1.4rem}
.options{display:grid;align-content:center;gap:.8rem;min-width:0}
label,summary{font-weight:700;cursor:pointer;display:block;padding:.25rem}
.options button{min-height:44px;min-width:44px}
@media(max-width:700px){.panel{grid-template-columns:100%;gap:.4rem;padding:1rem}.options{gap:.25rem}canvas{max-height:42dvh}}
</style>
