<script setup>
import { ArrowUp } from 'lucide-vue-next'
import { revealVisit } from '~/utils/reveal'
const route=useRoute()
const marker=ref()
const visible=ref(false)
const allowed=computed(()=>!['/login','/register','/wrapped'].includes(route.path))
const topButton=ref()
let collisionFrame,layout
function schedule(){
  if(collisionFrame||!topButton.value)return
  collisionFrame=requestAnimationFrame(()=>{
    collisionFrame=0
    const el=topButton.value
    if(!el)return
    const box=el.getBoundingClientRect()
    const bottom=box.bottom+(parseFloat(el.style.getPropertyValue('--avoid'))||0)
    const obstacles=[...document.querySelectorAll('.mq-pages,.mq-toolbar,main .sticky,.fixed:not(aside),[data-pagination],[data-floating-action]')]
      .filter(x=>!x.contains(el)&&!x.closest('aside'))
      .map(x=>x.getBoundingClientRect())
      .filter(r=>r.width&&r.height&&r.right>box.left-8&&r.left<box.right+8)
      .sort((a,b)=>b.bottom-a.bottom)
    let edge=bottom
    for(const r of obstacles)if(r.bottom>edge-box.height-10&&r.top<edge+10) edge=r.top-12
    el.style.setProperty('--avoid',Math.max(0,bottom-edge)+'px')
    el.style.visibility=edge<box.height+20?'hidden':''
  })
}
watch(topButton,schedule,{flush:'post'})
let threshold, stop, frame
function visit(){
  stop?.()
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{stop=revealVisit()})
}
onMounted(()=>{
  if (window.IntersectionObserver) {
    threshold=new IntersectionObserver(([entry])=>{
      visible.value=!entry.isIntersecting && entry.boundingClientRect.bottom<=0
    })
    threshold.observe(marker.value)
  }
  window.addEventListener('scroll',schedule,true)
  window.addEventListener('resize',schedule)
  layout=new ResizeObserver(schedule)
  layout.observe(document.body)
  visit()
})
watch(()=>route.path,visit,{flush:'post'})
onBeforeUnmount(()=>{
  stop?.()
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll',schedule,true)
  window.removeEventListener('resize',schedule)
  layout?.disconnect()
  cancelAnimationFrame(collisionFrame)
  threshold?.disconnect()
})
function toTop(){
  if (document.activeElement?.matches(':focus-visible')) document.querySelector('.skip-main')?.focus({preventScroll:true})
  window.scrollTo({top:0,behavior:motionScroll()})
}
</script>
<template>
  <Teleport to="body">
    <span ref="marker" aria-hidden="true" class="mq-scroll-marker" />
    <Transition name="mq-return">
      <button ref="topButton" v-if="visible && allowed" type="button" class="mq-to-top" aria-label="Kembali ke atas" @click="toTop">
        <ArrowUp :size="23" :stroke-width="2.75" aria-hidden="true" />
      </button>
    </Transition>
  </Teleport>
</template>
