<script setup>
import {X,Play,Pause,ChevronLeft,ChevronRight,RotateCcw} from 'lucide-vue-next'
import {date,worlds,subjects,fmt} from './story'
import {useStoryClock} from './clock'
import Favorite from './Favorite.vue'
import Metric from './Metric.vue'
import World from './World.vue'
const Poster=defineAsyncComponent(()=>import('./Poster.vue'))
const props=defineProps({campaign:Object,user:Object,data:Object,story:Array})
const rows=subjects(props.data.subjects)
const period=date(props.campaign.from)+' – '+date(props.campaign.until)
const first=props.user.nama?.trim().split(/\s/)[0]
const recap=props.story.filter(m=>['answered','minutes','streak','accuracy','days','games','quiz'].includes(m.key)).slice(0,3)
const slides=computed(()=>[{key:'intro',style:'intro',theme:'PM'},...props.story,{key:'end',style:'end',theme:props.story.find(m=>m.key==='reveal')?.theme||'PM'}])
const c=reactive(useStoryClock(slides,props.campaign,props.user.user_id))
const s=computed(()=>c.scene)
const stage=ref()
const mini=ref(false)
function move(e){
 if(c.reduced||c.stopped)return
 for(const [name,v] of [['--mx',e.clientX/innerWidth],['--my',e.clientY/innerHeight]])stage.value.style.setProperty(name,String(v*2-1))
}
let celebrated=false
watch(s,async item=>{
 if(item.key==='end'&&props.campaign.celebrate&&!celebrated&&!c.reduced&&!c.stopped){
  celebrated=true
  const fire=(await import('canvas-confetti')).default
  if(stage.value&&s.value.key==='end'&&!c.stopped)fire({particleCount:42,ticks:95,zIndex:905,disableForReducedMotion:true,colors:['#ffda55','#50e2ff','#ff924a']})
 }
})
onMounted(()=>{mini.value=innerWidth<600||navigator.hardwareConcurrency<=4})
</script>
<template>
<main class="reel" ref="stage" :data-scene="s.key" :class="{still:c.reduced||c.paused,frozen:c.stopped}" :style="{'--accent':worlds[s.theme][1],'--deep':worlds[s.theme][0]}" @pointermove="move" data-lenis-prevent>
 <World class="background" :key="s.key" :code="s.key==='hold'&&c.energy>.3?rows[0].subject:s.theme" :kind="s.style" :time="c.reduced?2:c.time" :energy="c.energy" :mini="mini"/>
 <header>
  <div class="segments" aria-hidden="true"><span v-for="(part,i) in slides" :key="part.key"><i :style="{transform:'scaleX('+(i<c.index?1:i>c.index?0:s.key==='hold'?c.energy:c.duration&&!c.reduced?c.time/c.duration:1)+')'}"/></span></div>
  <div class="controls">
   <b>MATRIQ　/　{{c.index+1}} · {{slides.length}}</b>
   <button v-if="!c.reduced" :aria-label="c.paused?'Lanjutkan animasi':'Jeda animasi'" @click="c.paused=!c.paused"><Play v-if="c.paused"/><Pause v-else/></button>
   <NuxtLink to="/dashboard" aria-label="Tutup Wrapped"><X/></NuxtLink>
  </div>
 </header>
 <div class="stage" @pointerdown="c.down" @pointerup="c.up" aria-live="polite">
  <Transition :name="['iris','cut','spinIn'][c.index%3]">
   <div class="shot" :key="s.key">
    <section v-if="s.key==='intro'||s.key==='end'" class="pair opening">
     <div class="copy" v-if="s.key==='intro'">
      <p class="kicker">Hai{{first&&first.length<=16?', '+first:''}}!</p>
      <h1>MATRIQ<em>Wrapped</em></h1>
      <p><b>{{campaign.title}}</b><br>{{period}}</p>
      <p v-if="campaign.description" class="description">{{campaign.description}}</p>
      <button class="pill" @click="c.next">Mulai cerita <Play/></button>
     </div>
     <div v-else class="copy">
      <p class="kicker">Matriq Wrapped</p>
      <h1>Jejakmu<em>sejauh ini.</em></h1>
      <p v-for="m in recap" :key="m.key"><b>{{typeof m.value==='number'?fmt(m.value):m.value}} {{m.unit}}</b> · {{m.label}}</p>
      <p>Bagian mana yang ingin kamu simpan?</p>
      <button class="pill" @click="c.share=true">Buat kartu</button>
     </div>
     <video v-if="campaign.clip&&s.key==='intro'" controls playsinline preload="none" :src="campaign.clip"/>
     <div v-else class="orbit"><img :src="s.key==='intro'?'/mascot/senang.svg':'/mascot/thumbs.svg'" alt=""></div>
    </section>
    <Favorite v-else-if="['guess','hold','reveal'].includes(s.key)" :clock="c" :rows="rows" :period="period"/>
    <Metric v-else :s="s" :c="c" :d="data" :rows="rows"/>
   </div>
  </Transition>
 </div>
 <footer class="controls">
  <button aria-label="Sebelumnya" :disabled="!c.index" @click="c.prev"><ChevronLeft/></button>
  <button v-if="s.key!=='end'" @click="c.go(slides.length-1)">Lewati</button>
  <button v-else @click="c.go(0)"><RotateCcw/> Putar ulang</button>
  <button aria-label="Berikutnya" :disabled="s.key==='end'" @click="c.next"><ChevronRight/></button>
 </footer>
 <Poster v-if="c.share" :initial="s.key" :list="slides" :name="user.nama" :period="period" :campaign="campaign" @close="c.share=false"/>
</main>
</template>
<style>
.reel{--mx:0;--my:0;position:fixed;inset:0;height:100dvh;z-index:900;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:#10235c;color:#fff;isolation:isolate;overflow:hidden;padding:max(env(safe-area-inset-top),12px) 0 max(env(safe-area-inset-bottom),10px);overscroll-behavior:none}
:where(.reel) .world{display:block;width:100%;height:100%;pointer-events:none}
.reel .background{position:absolute;inset:0;z-index:-2}
.reel:before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse,#09093966,transparent 92%);z-index:-1}
.reel>header,.reel>footer{width:min(94%,1450px);margin:auto}
.reel .segments{display:flex;gap:4px;margin-bottom:6px}
.reel .segments span{height:4px;background:#ffffff42;flex:1;border-radius:3px;overflow:hidden}
.reel .segments i{display:block;height:100%;background:#ffda46;transform-origin:left}
.reel .controls{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.reel .controls b{margin-right:auto;letter-spacing:.06em;font-size:.875rem}
.reel .controls :is(button,a){display:flex;align-items:center;justify-content:center;gap:.6rem;min-width:46px;min-height:46px;border-radius:3rem;background:#0b113a99;padding:0 .72rem;font-weight:700}
.reel .controls :disabled{opacity:.4}
.reel button:enabled,.reel summary{cursor:pointer}
.reel :focus-visible{outline:3px solid #fff;outline-offset:4px;box-shadow:0 0 0 6px #11204b}
.reel .stage{position:relative;touch-action:pan-y pinch-zoom;user-select:none}
.reel .shot{position:absolute;inset:0;display:flex;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:1rem 6vw}
.reel .shot>section{margin:auto;width:100%;min-width:0}
.reel .pair{display:flex;justify-content:space-evenly;align-items:center;gap:5vw;max-width:1260px}
:where(.reel) .copy{display:flex;align-items:flex-start;flex-direction:column;gap:clamp(.65rem,2dvh,1.75rem);max-width:56%;min-width:0}
:where(.reel) .shot :is(h1,p,h2){overflow-wrap:anywhere;text-wrap:balance;color:inherit}
:where(.reel) .shot h1{font-size:clamp(2rem,5vw,5rem);font-weight:1000;letter-spacing:-.055em;line-height:1.01}
:where(.reel) .shot p{font-size:clamp(1rem,1.5vw,1.45rem);max-width:42ch;font-weight:600;line-height:1.4}
:where(.reel) .shot .kicker{font-size:clamp(.86rem,1.4vw,1.5rem);text-transform:uppercase;font-weight:900;letter-spacing:.09em;color:#fff}
.reel .pill{display:inline-flex;align-items:center;justify-content:center;gap:.75rem;background:#ffda46;color:#101632;border:3px solid #101632;box-shadow:4px 5px #101632;font-weight:900;min-height:48px;padding:.6rem 1.3rem;border-radius:3rem;transition:transform .2s}
.reel .pill:hover,.reel .controls :enabled:hover{transform:translateY(-3px);background:white;color:#101632}
.reel .opening h1{font-size:min(9vw,14dvh);line-height:.9;text-shadow:.05em .06em #101632;animation:cutIn .68s both}
.reel .opening em{display:block;color:#ffde50;transform:rotate(-6deg);margin-bottom:.24em;animation:punch .66s .3s backwards}
.reel .opening .description{font-size:1rem}
.reel .opening video,.reel .orbit{width:min(39vw,53dvh);max-height:54dvh}
.reel .orbit{position:relative;aspect-ratio:1;transform:translate(calc(var(--mx)*18px),calc(var(--my)*18px));transition:transform .25s}
.reel .orbit:before,.reel .orbit:after{content:'';position:absolute;inset:0;border-radius:50%;border:4px dashed #ffda46;animation:roundTrip 38s linear infinite}
.reel .orbit:after{inset:4%;background:#ffac32;clip-path:polygon(0 35%,22% 30%,16% 0,45% 19%,70% 1%,75% 31%,100% 39%,80% 61%,96% 91%,60% 80%,40% 100%,31% 79%,0 85%,18% 55%);animation-direction:reverse;z-index:-1}
.reel .orbit img{position:relative;width:100%;height:100%;object-fit:contain;animation:bob 3s ease-in-out infinite alternate}
.reel .iris-enter-active{animation:openLens .5s both}
.reel .cut-enter-active{animation:cutIn .48s both}
.reel .spinIn-enter-active{animation:punch .5s both}
.reel :is(.iris-leave-active,.cut-leave-active,.spinIn-leave-active){animation:exitShot .28s both;pointer-events:none}
@keyframes roundTrip{to{rotate:360deg}}
@keyframes bob{from{transform:rotate(-6deg) scale(.89)}to{transform:rotate(5deg) translateY(-5%)}}
@keyframes punch{from{scale:.45;rotate:14deg;opacity:0}70%{scale:1.05}}
@keyframes openLens{from{clip-path:circle(0)}to{clip-path:circle(78%)}}
@keyframes cutIn{from{clip-path:inset(0 100% 0 0);translate:-8%}to{clip-path:inset(-10%)}}
@keyframes exitShot{to{opacity:0;scale:1.3;rotate:-6deg}}
.reel.frozen *,.reel.frozen :before,.reel.frozen :after{animation-play-state:paused!important}
.reel.still *,.reel.still :before,.reel.still :after{animation:none!important;transition:none!important}
@media(max-width:760px){
.reel .pair{flex-direction:column;text-align:center;gap:3dvh}
.reel .opening{flex-direction:column-reverse}
.reel .opening h1{font-size:min(16vw,10dvh)}
.reel .opening video,.reel .orbit{width:min(56vw,27dvh);max-height:27dvh}
.reel .copy{align-items:center;max-width:100%}
.reel .chart h1{font-size:1.75rem}
}
</style>
