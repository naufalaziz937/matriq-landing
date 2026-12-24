import { ref,computed,onMounted,onBeforeUnmount,watch } from 'vue'
export function useStoryClock(slides,campaign,uid){
 const index=ref(0),paused=ref(false),hidden=ref(false),reduced=ref(false),share=ref(false)
 const scene=computed(()=>slides.value[index.value])
 const time=ref(0),energy=ref(0),holding=ref(false),guess=ref(''),flipped=ref(false)
 const stopped=computed(()=>paused.value||hidden.value||share.value)
 const key='wrapped:'+uid+':'+campaign.id+':'+campaign.from
 const duration=computed(()=>{
   const s=scene.value
   if(['intro','end','guess','hold'].includes(s.key))return 0
   if(['reveal','ranking','personality'].includes(s.key))return 8
   // Leave more reading time for comparisons and longer explanations.
   return Math.min(7,Math.max(4.5,s.body.length/18+1))
 })
 let frame,last,media,gesture
 function go(i){
   if(i<0||i>=slides.value.length)return
   index.value=i;time.value=0;energy.value=0;holding.value=false;flipped.value=false
   if(i===0)guess.value=''
   try{sessionStorage.setItem(key,scene.value.key)}catch{}
 }
 function next(){go(index.value+1)}
 function prev(){go(index.value-1)}
 function reveal(){
   if(scene.value.key==='hold')next()
 }
 function tick(now){
   const dt=Math.min(.1,(now-last)/1000)
   last=now
   if(!stopped.value){
     if(!reduced.value)time.value+=dt
     if(!reduced.value&&duration.value&&time.value>=duration.value)next()
   }
   if(scene.value.key==='hold'&&!hidden.value&&!share.value){
     energy.value=Math.max(0,Math.min(1,energy.value+(holding.value?dt/1.65:-dt*1.7)))
     if(energy.value===1)reveal()
   }
   if(!hidden.value&&(!stopped.value&&!reduced.value||!share.value&&(holding.value||energy.value)))frame=requestAnimationFrame(tick)
 }
 function refresh(){
   cancelAnimationFrame(frame)
   last=performance.now()
   if(!hidden.value)frame=requestAnimationFrame(tick)
 }
 watch([stopped,reduced,holding],refresh)
 function visibility(){
   hidden.value=document.hidden
   if(hidden.value)holding.value=false
 }
 function preference(){reduced.value=media.matches}
 function keys(e){
   if(share.value||e.target.closest?.('video, input, select, [role=combobox]'))return
   if(e.key==='ArrowRight')next()
   else if(e.key==='ArrowLeft')prev()
   else if(e.key===' '&&!e.target.closest('button,a'))paused.value=!paused.value
   else if(e.key==='Escape')navigateTo('/dashboard')
   else return
   e.preventDefault()
 }
 function down(e){
   gesture=e.target.closest('button,a,video,summary')?null:[e.clientX,e.clientY]
 }
 function up(e){
   if(!gesture||window.getSelection()?.toString())return
   const dx=e.clientX-gesture[0],dy=e.clientY-gesture[1]
   gesture=null
   if(Math.abs(dy)>55)return
   if(Math.abs(dx)>48)dx<0?next():prev()
   else if(Math.abs(dx)<10&&scene.value.key!=='hold'&&scene.value.key!=='guess')e.clientX<innerWidth*.24?prev():next()
 }
 onMounted(()=>{
   media=matchMedia('(prefers-reduced-motion: reduce)')
   preference();visibility()
   media.addEventListener('change',preference)
   try{
     const stored=sessionStorage.getItem(key)
     const i=slides.value.findIndex(s=>s.key===stored)
     if(i>0&&i<slides.value.length-1)go(i)
   }catch{}
   document.addEventListener('visibilitychange',visibility)
   document.addEventListener('keydown',keys)
   refresh()
 })
 onBeforeUnmount(()=>{
   cancelAnimationFrame(frame)
   document.removeEventListener('visibilitychange',visibility)
   document.removeEventListener('keydown',keys)
   media.removeEventListener('change',preference)
 })
 return {time,energy,holding,guess,flipped,index,paused,stopped,reduced,share,scene,duration,go,prev,next,reveal,down,up}
}
