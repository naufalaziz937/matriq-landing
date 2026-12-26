<script setup>
import { placeFloating } from '~/utils/floating'
defineOptions({inheritAttrs:false})
const props=defineProps({
  anchor:Object,
  label:{type:String,required:true},
  width:{type:Number,default:288},
  search:Boolean
})
const open=defineModel({type:Boolean,required:true})
const panel=ref()
const id=useId()
const supported=import.meta.client && 'showPopover' in HTMLElement.prototype
function close(restore=false) {
  open.value=false
  if (restore) props.anchor?.focus({preventScroll:true})
}
function retire(el) {
  el.inert=true
  el.setAttribute('aria-hidden','true')
}
function key(event) {
  if(event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return
  if(event.key==='Escape' && open.value){
    event.preventDefault()
    event.stopPropagation()
    close(true)
    return
  }
  const arrow=['ArrowUp','ArrowDown'].includes(event.key)
  if(!arrow && (!open.value || props.search || !['Home','End'].includes(event.key)))return
  if(!open.value && props.search)return
  event.preventDefault()
  if(!open.value)open.value=true
  nextTick(()=>{
    const items=[...panel.value?.querySelectorAll('a[href],button:enabled,input:enabled')||[]].filter(el=>el.getClientRects().length)
    const index=items.indexOf(document.activeElement)
    const last=items.length-1
    if(index===0 && event.key==='ArrowUp' && props.search) return props.anchor.focus({preventScroll:true})
    const next=event.key==='Home'?0:event.key==='End'?last:event.key==='ArrowDown'?(index===last?0:index+1):(index<=0?last:index-1)
    items[next]?.focus()
  })
}
watch(()=>props.anchor,(anchor,_,cleanup)=>{
  if (!anchor) return
  anchor.addEventListener('keydown',key)
  cleanup(()=>anchor.removeEventListener('keydown',key))
},{immediate:true})
watch([panel,()=>props.anchor,open],([el,anchor,active],_,cleanup)=>{
  if(!el || !anchor || !active)return
  const controller=new AbortController()
  const {signal}=controller
  anchor.setAttribute('aria-controls',id)
  el.removeAttribute('aria-hidden')
  el.inert=false
  if(supported && !el.matches(':popover-open')) el.showPopover()
  const dispose=placeFloating(anchor,el,{
    width:props.width,end:!props.search,maxHeight:430,dismiss:()=>close()
  })
  function outside(e){
    if(!el.contains(e.target) && !anchor.contains(e.target) &&
      !(props.search && anchor.parentElement.contains(e.target)))close()
  }
  document.addEventListener('pointerdown',outside,{capture:true,signal})
  document.addEventListener('focusin',outside,{signal})
  cleanup(()=>{
    controller.abort()
    anchor.removeAttribute('aria-controls')
    dispose()
  })
},{flush:'post'})
const route=useRoute()
watch(()=>route.fullPath,()=>close())
</script>
<template>
  <Teleport to="body" :disabled="supported">
    <Transition name="mq-pop" @before-leave="retire">
      <div v-if="open" v-bind="$attrs" :id="id" ref="panel" class="mq-flyout" :popover="supported?'manual':undefined"
        role="group" :aria-label="label" @keydown="key">
        <slot/>
      </div>
    </Transition>
  </Teleport>
</template>
