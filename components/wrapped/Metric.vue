<script setup>
import {fmt,worlds} from './story'
import World from './World.vue'
const props=defineProps({s:Object,c:Object,d:Object,rows:Array})
const value=computed(()=>{
 const a=props.s.value
 if(typeof a!=='number'||!Number.isInteger(a))return a
 const p=props.c.reduced||props.c.paused?1:Math.min(1,props.c.time/1.25)
 return fmt(Math.round(a*(1-(1-p)**4)))
})
const art=computed(()=>props.s.style)
const fraction=computed(()=>props.s.key==='strong'?props.rows.find(x=>x.subject===props.s.value).hits/props.rows.find(x=>x.subject===props.s.value).n:props.d.hits/props.d.answered)
</script>
<template>
<section v-if="art==='ranking'" class="pair chart">
  <div class="copy">
    <p class="kicker">Urutan subtes</p><h1>{{s.value}}</h1><p>{{s.body}}</p>
  </div>
  <ol>
    <li v-for="(r,i) in rows" :key="r.subject" :style="{'--i':i,'--t':worlds[r.subject][1]}">
      <span>0{{i+1}}</span><b>{{r.subject}}</b>
      <i :style="{width:(100*r.n/rows[0].n)+'%'}"/><strong>{{fmt(r.n)}}</strong>
    </li>
  </ol>
</section>
<section v-else :class="['metric',art]">
 <div v-if="art==='identity'||art==='tough'" class="stamp"><World small :time="c.reduced?2:c.time" :code="s.theme"/></div>
 <div v-if="art==='clock'" class="face"><i/><b/></div>
 <div v-if="art==='sky'" class="sun" :class="{moon:s.value==='Malam'}"/>
 <div v-if="art==='path'" class="trail">
  <svg viewBox="0 0 400 200" aria-hidden="true"><path d="M-10 120 Q50 30 90 80 T180 90 Q220 10 265 90 T420 65" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle v-for="(pt,i) in [[42,69],[108,96],[185,80],[260,81],[342,122]]" :key="i" :cx="pt[0]" :cy="pt[1]" r="13" stroke="currentColor" stroke-width="4" fill="#ffda46" :style="{'--i':i}"/></svg>
 </div>
 <div v-if="art==='growth'" class="bars">
  <div v-for="n in [d.growth.before_pct,d.growth.after_pct]" :key="n" :style="{height:Math.max(7,n)+'%'}">{{fmt(n)}}%</div>
 </div>
 <div v-if="art==='ring'" class="meter-art">
  <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#ffffff26" stroke-width="12"/><circle cx="60" cy="60" r="52" stroke-width="12" stroke-linecap="round" fill="none" stroke="currentColor" pathLength="100" :stroke-dasharray="(fraction*100)+' 100'" transform="rotate(-90 60 60)"/></svg>
 </div>
 <div class="copy">
   <h2 class="kicker">{{s.label}}</h2>
   <h1 :class="{long:String(value).length>6}">{{value}}</h1>
   <b v-if="s.unit" class="unit">{{s.unit}}</b>
   <p>{{s.body}}</p>
   <NuxtLink class="pill" v-if="art==='tough'" :to="{path:'/practice/configure/'+s.theme,query:{topic:d.tough.topic}}">Latih lagi</NuxtLink>
   <button v-if="art==='identity'" class="pill" @click="c.share=true">Simpan kartu</button>
 </div>
</section>
</template>
<style scoped>
.metric{display:flex;align-items:center;justify-content:center;gap:5vw;width:min(100%,1220px);margin:auto}
.metric .copy{flex:1;max-width:55%}
.metric h1{font-size:clamp(4rem,min(13vw,20dvh),15rem);color:var(--accent);font-variant-numeric:tabular-nums;animation:impact .75s cubic-bezier(.14,.84,.3,1.4) both}
.metric h1.long,.identity h1,.tough h1{font-size:clamp(2rem,min(6vw,10dvh),7rem)}
.unit{font-size:clamp(1.25rem,3.7vw,4rem);line-height:1;text-transform:uppercase}
.count,.arcade{text-align:center;transform:rotate(-4deg)}
.count .copy,.arcade .copy{align-items:center;max-width:100%}
.count h1,.arcade h1{font-size:clamp(5rem,min(23vw,34dvh),23rem);-webkit-text-stroke:.025em #101632;paint-order:stroke fill;text-shadow:.04em .05em #101632,.045em .065em #fff}
.count .unit,.arcade .kicker{background:#ffda46;padding:.2em .55em;color:#101632;transform:rotate(7deg)}
.clock,.sky,.growth{flex-direction:row-reverse}
.face,.sun,.stamp,.bars,.meter-art,.trail{width:min(36vw,46dvh);aspect-ratio:1;position:relative;color:var(--accent)}
.stamp{animation:pop 1.2s cubic-bezier(.2,.8,.2,1.2) both;background:var(--deep);border:5px dashed var(--accent);border-radius:50%;padding:4%}
.face{border:8px solid var(--accent);border-radius:50%;background:repeating-conic-gradient(var(--accent) 0deg 1deg,transparent 1deg 6deg)}
.face:before{content:'';position:absolute;inset:6%;border-radius:50%;background:var(--deep)}
.face i,.face b{position:absolute;width:4%;left:48%;bottom:50%;height:41%;background:var(--accent);border-radius:1rem;transform-origin:bottom;animation:spin 4s linear infinite}
.face b{height:28%;background:#fff;animation-duration:20s;rotate:90deg}
.sun{background:#ffd84a;border-radius:50%;box-shadow:0 0 0 2vw #ffa72766,0 0 0 4vw #ff98182b;animation:breathe 3s ease-in-out infinite alternate}
.sun.moon{background:#fff3c9;box-shadow:0 0 48px #f3dfff66}
.moon:before{content:'';position:absolute;inset:-9% 0 15% 19%;background:var(--deep);border-radius:50%}
.trail{display:grid;place-items:center;transform:rotate(-18deg)}
.trail path{stroke-dasharray:700;animation:trace 2s both}
.trail circle{animation:pop .5s calc(var(--i)*.24s) both;transform-origin:center;transform-box:fill-box}
.meter-art circle+circle{animation:meter 1.3s both}
.bars{display:flex;align-items:end;gap:6%;justify-content:center}
.bars div{background:var(--accent);width:41%;text-align:center;color:var(--deep);font-weight:900;font-size:clamp(.8rem,2.5vw,2rem);border-radius:.6rem;animation:rise 1s both;min-height:2rem;transform-origin:bottom}
.bars div:first-child{background:#fff;animation-duration:.65s}
.chart ol{display:grid;gap:1.25rem;width:100%;max-width:530px}
.chart li{display:grid;grid-template-columns:2rem 3.4em 1fr auto;align-items:center;gap:.5rem;font-size:clamp(1rem,1.7vw,1.6rem);animation:enter .45s calc(var(--i)*.13s) backwards}
.chart li span{opacity:.8;font-size:.75em}
.chart li i{background:var(--t);height:.85em;border-radius:.45rem;transform-origin:left;animation:grow .9s calc(var(--i)*.12s) backwards}
@keyframes trace{from{stroke-dashoffset:700}}
@keyframes meter{from{stroke-dasharray:0 100}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes rise{from{transform:scaleY(0)}}
@keyframes enter{from{transform:translateX(25%);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pop{from{transform:scale(.1) rotate(-120deg)}}
@keyframes impact{from{transform:scale(.6) rotate(9deg);opacity:0}}
@keyframes breathe{to{transform:scale(.88) translateY(3%)}}
@media(max-width:760px){
 .metric{flex-direction:column;gap:3vh;text-align:center}
 .metric .copy{max-width:100%;align-items:center}
 .metric h1{font-size:min(23vw,14dvh)}
 .metric h1.long,.identity h1,.tough h1{font-size:min(11vw,7dvh)}
 .face,.sun,.stamp,.bars,.meter-art,.trail{width:min(61vw,28dvh)}
 .chart ol{gap:1rem}
 .count h1,.arcade h1{font-size:29vw}
}
</style>
