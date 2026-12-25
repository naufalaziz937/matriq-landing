<script setup>
import { ArrowUp } from 'lucide-vue-next'
import { revealVisit } from '~/utils/reveal'
const route=useRoute()
const marker=ref()
const visible=ref(false)
const allowed=computed(()=>!['/login','/register','/wrapped'].includes(route.path))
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
  visit()
})
watch(()=>route.path,visit,{flush:'post'})
onBeforeUnmount(()=>{
  stop?.()
  cancelAnimationFrame(frame)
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
      <button v-if="visible && allowed" type="button" class="mq-to-top" aria-label="Kembali ke atas" @click="toTop">
        <ArrowUp :size="23" :stroke-width="2.75" aria-hidden="true" />
      </button>
    </Transition>
  </Teleport>
</template>
