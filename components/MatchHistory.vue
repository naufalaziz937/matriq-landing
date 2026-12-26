<script setup>
import { ArrowLeft, ArrowRight, RotateCcw, Swords } from 'lucide-vue-next'
const {api,error,busy}=useCommunity('/showcase')
const route=useRoute()
const handle=String(route.query.opponent||'').replace(/^@/,'')
const mode=ref(''),outcome=ref(''),page=ref(0),data=ref(),rail=ref()
const stats=computed(()=>data.value?.stats)
const labels={'1':'Menang','0':'Seri','-1':'Kalah'}
let version=0
async function load(n=0){
  const id=++version
  const result=await api('history',{handle,mode:mode.value,outcome:outcome.value,page:n})
  if(id!==version)return
  data.value=result
  page.value=n
  await nextTick()
  if(rail.value)rail.value.scrollLeft=0
}
watch([mode,outcome],()=>load())
onMounted(async()=>{
  await load()
  if(route.hash==='#matches'&&!window.scrollY)scrollToContent(document.getElementById('matches'))
})
function step(direction){
  if(!rail.value)return
  const width=rail.value.firstElementChild.offsetWidth+16
  rail.value.scrollBy({left:direction*width,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
let drag
function down(e){
  if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('a,summary,button'))return
  drag={x:e.clientX,left:rail.value.scrollLeft}
  rail.value.setPointerCapture(e.pointerId)
  rail.value.classList.add('dragging')
}
function move(e){
  if(drag&&rail.value.hasPointerCapture(e.pointerId))rail.value.scrollLeft=drag.left+drag.x-e.clientX
}
function release(){
  drag=null
  rail.value?.classList.remove('dragging')
}
</script>
<template>
  <section id="matches" class="stack history" aria-labelledby="match-title">
    <div class="line between">
      <h2 id="match-title">{{handle?'Kamu dan @'+handle:'Riwayat Pertandingan'}}</h2>
      <div class="line">
        <NuxtLink v-if="handle" to="/profile#matches">Semua pertandingan</NuxtLink>
        <NuxtLink class="btn primary" to="/play"><Swords :size="17"/> Main</NuxtLink>
      </div>
    </div>
    <div class="filters">
      <select v-app-select v-model="mode" aria-label="Mode pertandingan">
        <option value="">Semua mode</option><option value="practice">Latihan</option><option value="quiz">Quiz Kilat</option>
      </select>
      <select v-app-select v-model="outcome" aria-label="Hasil pertandingan">
        <option value="">Semua hasil</option><option value="1">Menang</option><option value="-1">Kalah</option><option value="0">Seri</option>
      </select>
    </div>
    <dl v-if="stats" class="totals" aria-live="polite">
      <div v-for="(text,key) in {count:'Total',wins:'Menang',losses:'Kalah',draws:'Seri',rate:'Win rate'}" :key="key">
        <dt>{{text}}</dt><dd>{{stats[key]??'—'}}{{key==='rate'&&stats.rate!=null?'%':''}}</dd>
      </div>
    </dl>
    <p v-if="handle&&stats?.count" class="muted">Rata-rata skor {{stats.average}} vs {{stats.other}} · Kemenangan beruntun {{stats.streak}} vs {{stats.rivalStreak}}</p>
    <CommunityState :busy="busy" :ready="!!data" shape="leaderboard" :error="error" :empty="data&&!data.rows.length?'Belum ada pertandingan yang sesuai.':''" @retry="load(page)"/>
    <template v-if="data?.rows.length">
      <div v-if="data.rows.length>1" class="line between">
        <small>Terbaru lebih dulu</small>
        <div class="line"><button aria-label="Kartu sebelumnya" @click="step(-1)"><ArrowLeft :size="18"/></button>
          <button aria-label="Kartu berikutnya" @click="step(1)"><ArrowRight :size="18"/></button></div>
      </div>
      <div ref="rail" role="region" aria-label="Hasil pertandingan" tabindex="0" class="rail cursor-grab"
        @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)"
        @pointerdown="down" @pointermove="move" @lostpointercapture="release" @pointercancel="release" @dragstart.prevent>
        <article v-for="m in data.rows" :key="m.id" class="record" :data-outcome="m.outcome">
          <header><strong>{{labels[m.outcome]}}</strong><span>{{m.mode==='practice'?'Latihan':'Quiz Kilat'}} · {{m.subject||'Subtes tidak tercatat'}}</span></header>
          <div class="body">
            <time :datetime="m.ended">{{communityDate(m.ended)}}</time>
            <div class="duel">
              <strong>{{m.hits}} <small>vs</small> {{m.rival}}</strong>
              <MatriqAvatar :src="m.photo" :name="m.handle" :size="36"/>
              <NuxtLink v-if="m.handle" :to="'/profile?opponent='+m.handle+'#matches'">@{{m.handle}}</NuxtLink>
              <span v-else>Pemain tidak tersedia</span>
            </div>
            <dl class="metrics">
              <div><dt>Level</dt><dd>{{m.level_at_start??'Tidak tercatat'}}</dd></div>
              <div><dt>Perubahan poin</dt><dd>{{m.points_delta==null?'Tidak tercatat':(m.points_delta>0?'+':'')+m.points_delta}}</dd></div>
              <div><dt>Akurasi</dt><dd>{{m.accuracy}}%</dd></div>
            </dl>
            <div class="line between">
              <details><summary>Detail hasil</summary>
                <p>{{m.title}} · {{m.total}} soal</p><p>Peringkat {{m.place}} vs {{m.rival_place}}</p>
                <p v-for="(o,i) in m.others" :key="i">#{{o.place}} {{o.handle?'@'+o.handle:'Pemain tidak tersedia'}} · {{o.hits}} benar</p>
                <small>ID {{m.id}} <template v-if="m.previous">· Rematch dari {{m.previous}}</template></small>
              </details>
              <NuxtLink v-if="m.friend" class="btn primary" :to="{path:'/play',query:{invite:m.handle,previous:m.id}}"><RotateCcw :size="15"/> Rematch</NuxtLink>
            </div>
          </div>
        </article>
      </div>
    </template>
    <CommunityPager :page="page" :count="data?.rows.length" @change="load"/>
  </section>
</template>
<style scoped>
.history{min-width:0;container-type:inline-size}
.filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:.75rem}
.history .totals,.metrics{display:flex;gap:.75rem;flex-wrap:wrap;justify-content:space-between;border:0}
.history .totals{border-block:1px solid var(--learn-border);padding:1rem 0}
.history dt,.record time{font-size:.8rem;font-weight:700;color:var(--learn-muted)}
.history dd{font-size:1.25rem;font-weight:900}
.rail{display:flex;align-items:flex-start;gap:16px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scroll-padding-left:3px;scrollbar-width:thin;padding:3px 8px 14px 3px;user-select:none}
.rail.dragging{scroll-snap-type:none}
.record{flex:0 0 min(100%,370px);min-width:0;scroll-snap-align:start;border:2px solid #151b45;border-radius:18px;overflow:hidden;background:var(--learn-surface);box-shadow:4px 5px #151b45;--result:#ffc443}
.record[data-outcome="1"]{--result:#78dcc2}
.record[data-outcome="-1"]{--result:#ff8879}
.record header{display:flex;align-items:center;justify-content:space-between;padding:.65rem 1rem;background:var(--result);color:#151b45!important;gap:.6rem;border-bottom:2px solid #151b45}
.record header strong{font-size:1.1rem;font-weight:900}
.record header strong{color:#151b45!important}
.record header span{font-size:.8rem;font-weight:800;text-align:right;color:#151b45!important}
.record .body{display:grid;gap:.75rem;padding:1rem}
.duel{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem}
.duel strong{font-size:1.55rem;letter-spacing:-.04em;margin-right:auto}
.duel a{max-width:52%}
.history .metrics{border-block:1px dashed var(--learn-border);padding:.75rem 0}
.metrics dd{font-size:.86rem}
.record details[open]{width:100%}
.record details p{margin-top:.5rem}
@container(max-width:330px){.record .body{padding:.7rem}.duel strong{width:100%}.duel a{max-width:75%}.history .totals{justify-content:flex-start;gap:1rem}.record .btn,.record summary{padding:.4rem .55rem}}
</style>
