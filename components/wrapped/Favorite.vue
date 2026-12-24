<script setup>
import { subjectNames } from '~/utils/curriculum'
import { worlds,fmt,percent } from './story'
import World from './World.vue'
const props=defineProps({clock:Object,rows:Array,period:String})
const top=computed(()=>props.rows[0])
const kind=computed(()=>props.clock.scene.key)
function pick(code){ props.clock.guess=code;props.clock.next() }
function press(e){
 if(e.button!==0)return
 e.currentTarget.setPointerCapture(e.pointerId)
 props.clock.holding=true
}
function theme(k){return {'--card':worlds[k][0],'--tone':worlds[k][1]}}
</script>
<template>
<section v-if="kind==='guess'" class="choice">
  <div v-if="!clock.reduced&&!clock.paused" class="overture" aria-hidden="true"><span>Tujuh subtes.</span><strong>Satu kartu untukmu.</strong></div>
  <p class="kicker">Coba tebak</p>
  <h1>Subtes mana yang paling sering kamu kerjakan?</h1>
  <div class="fan">
    <button v-for="(v,k,i) in worlds" :key="k" :style="{...theme(k),'--i':i}" :aria-label="k+' · '+subjectNames[k]" @click="pick(k)">
      <World :code="k" small :time="2"/>
      <b>{{k}}</b>
    </button>
  </div>
  <button class="pill" @click="pick('')">Lewati tebakan</button>
</section>
<section v-else-if="kind==='hold'" class="mystery">
  <h1>Tahan untuk membuka</h1>
  <button class="sealed" :style="{'--e':clock.energy}" @pointerdown.prevent="press" @pointerup="clock.holding=false" @lostpointercapture="clock.holding=false" @pointercancel="clock.holding=false" @keydown.enter.prevent="clock.reveal" @keydown.space.prevent="clock.reveal" aria-label="Tahan atau tekan Enter untuk membuka kartu">
    <span>MATRIQ</span><b>?</b><span>WRAPPED</span>
  </button>
  <progress max="1" :value="clock.energy" aria-label="Buka kartu"/>
  <button class="pill" @click="clock.reveal">Buka langsung</button>
</section>
<section v-else class="pair hero">
  <div class="tilt">
    <button class="collect" @click="clock.flipped=!clock.flipped" :aria-pressed="clock.flipped" aria-label="Balik kartu" :style="theme(top.subject)">
      <span class="kicker">MATRIQ　/　01</span>
      <template v-if="!clock.flipped">
        <World small :code="top.subject" :time="clock.reduced?2:clock.time"/>
        <strong>{{top.subject}}</strong>
        <b>{{worlds[top.subject][2]}}</b>
      </template>
      <template v-else>
        <b>{{subjectNames[top.subject]}}</b>
        <strong class="detail">{{fmt(top.n)}}</strong>
        <b>jawaban</b>
        <span v-if="top.hits!=null">{{percent(top.hits,top.n)}} tepat</span>
      </template>
      <small>{{period}}</small>
    </button>
  </div>
  <div class="copy">
    <p class="kicker">{{clock.guess?(clock.guess===top.subject?'Tebakanmu tepat!':'Tebakanmu '+clock.guess+'. Ini hasilnya!'):'Subtes teratasmu'}}</p>
    <h1>{{subjectNames[top.subject]}}</h1>
    <p>{{clock.scene.body}}</p>
    <p v-if="top.n===rows[1]?.n" class="tie">Jumlahnya seri. Kode pertama dipilih menurut abjad.</p>
    <button class="pill" @click="clock.share=true">Simpan kartu</button>
  </div>
</section>
</template>
<style scoped>
.choice,.mystery{display:grid;place-items:center;gap:clamp(.7rem,2.5dvh,2rem);text-align:center;perspective:1200px}
.choice h1,.mystery h1{max-width:20ch;font-size:clamp(1.65rem,min(5vw,6dvh),4.5rem)}
.fan{display:flex;justify-content:center;flex-wrap:wrap;width:min(96%,1180px);padding:4dvh 0 1dvh}
.fan button,.collect,.sealed{position:relative;display:flex;align-items:center;justify-content:space-evenly;flex-direction:column;background:var(--card);color:var(--tone);border:3px solid currentColor;box-shadow:0 0 0 3px #101632,0 8px 0 2px #101632,0 18px 34px #0004;overflow:hidden}
.fan button{width:14%;aspect-ratio: .68;transform-origin:50% 140%;transform:rotate(calc((var(--i) - 3)*5deg));margin-inline:-.6%;padding:.5rem 0;border-radius:1.2rem;font-size:clamp(1rem,2.4vw,2.5rem);animation:deal .6s cubic-bezier(.2,.8,.2,1.25) calc(var(--i)*.08s + 1.6s) backwards;transition:translate .22s,scale .22s}
.fan button:is(:hover,:focus-visible){translate:0 -16%;scale:1.12;z-index:2}
.fan .world{height:64%}
.sealed,.collect{width:clamp(11rem,min(34vw,44dvh),29rem);aspect-ratio:.705;border-radius:1.6rem;letter-spacing:-.02em}
.sealed{width:min(32vw,38dvh);--tone:#ffe363;--card:#1a2e9e;touch-action:none;user-select:none;box-shadow:0 0 calc(30px + 90px * var(--e)) #ae7afb;transform:rotateY(calc(var(--mx)*22deg)) rotateX(calc(var(--my)*-20deg)) scale(calc(1 + .07 * var(--e)));animation:arrival .5s both}
.sealed b{font-size:min(22dvh,26vw);line-height:1}
.sealed span{font-weight:900;letter-spacing:.16em}
.sealed:before,.collect:before{content:'';position:absolute;inset:7px;pointer-events:none;border-radius:1rem;border:1px solid currentColor;opacity:.65}
.sealed:active b{animation:shake .16s infinite alternate}
.mystery progress{width:12rem;height:.8rem;accent-color:#ffdf55}
.tilt{perspective:1100px;transform:perspective(1200px) rotateY(calc(var(--mx)*16deg)) rotateX(calc(var(--my)*-15deg)) rotate(-4deg);transition:transform .15s ease-out}
.collect{animation:flip .92s cubic-bezier(.15,.74,.18,1.17) both;background:var(--card);font-size:clamp(.88rem,1.7vw,1.35rem);padding:5%}
.collect:after{content:'';inset:-40%;position:absolute;pointer-events:none;background:linear-gradient(115deg,transparent 40%,#ffffff45 48%,transparent 54%);animation:sweep 4s infinite}
.collect .world{height:46%}
.collect .kicker{color:inherit;font-size:.85em}
.collect strong{font-size:min(11dvh,10vw);line-height:.83;letter-spacing:-.08em}
.collect[aria-pressed=true]{animation:reverseFlip .6s both;background:var(--tone);color:var(--card)}
.collect .detail{font-size:clamp(1rem,4vw,3rem);overflow-wrap:anywhere}
.collect small{font-size:clamp(.63rem,1vw,.86rem)}
.hero .copy{animation:label .6s .64s backwards}
.hero h1{font-size:clamp(2rem,min(5.3vw,8dvh),6.5rem)}
.hero .tie{font-size:.83rem}
.overture{position:absolute;inset:0;z-index:3;background:#281359;color:#fff;display:grid;place-content:center;font-size:clamp(2rem,7vw,7rem);font-weight:950;line-height:1.05;letter-spacing:-.05em;animation:curtain 1.85s both;pointer-events:none}
.overture strong{color:#ffda46;animation:letterpress .52s .55s both}
.overture span{animation:letterpress .4s .15s both}
.choice:focus-within .overture{display:none}
:global(.reel.still .overture){display:none}
@keyframes curtain{0%,76%{clip-path:inset(0)}100%{clip-path:inset(50% 0)}}
@keyframes letterpress{from{clip-path:inset(100% 0 0);scale:1.4;rotate:-8deg}to{clip-path:inset(-15%)}}
@keyframes deal{from{opacity:0;transform:translateY(80%) rotate(30deg) scale(.5)}}
@keyframes flip{0%{transform:rotateY(-190deg) scale(.65);filter:brightness(.1)}45%{filter:brightness(.4)}75%{transform:rotateY(12deg) scale(1.04);filter:brightness(1.4)}}
@keyframes reverseFlip{from{transform:rotateY(120deg)}}
@keyframes sweep{0%,35%{translate:-80%}80%,100%{translate:85%}}
@keyframes arrival{from{transform:translateZ(-500px) rotate(20deg);opacity:.2}}
@keyframes shake{from{translate:-2px}to{translate:2px}}
@keyframes label{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@media(max-width:760px){
.fan{max-width:430px;gap:1rem 2%;padding:0}
.fan button{width:22%;border-radius:.7rem;margin:0;transform:rotate(calc((var(--i) - 3)*2deg));border-width:2px}
.hero .collect{width:min(55vw,28dvh)}
.collect strong{font-size:clamp(2rem,11vw,4rem)}
.hero h1{font-size:clamp(1.5rem,7.5vw,2.25rem)}
.hero .copy{gap:.55rem}
.sealed{width:min(62vw,35dvh)}
}
</style>
