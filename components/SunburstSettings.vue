<script setup>
import registry from '~/utils/cursor-manifest.json'
const enabled=useState('sunburst',()=>true)
const animated=useState('cursorAnimated',()=>true)
const size=useState('cursorSize',()=>32)
const box=reactive({x:25,y:25,w:50,h:50})
const edges={'ew-resize':[1,.5],'ns-resize':[.5,1],'nesw-resize':[1,0],'nwse-resize':[1,1],'col-resize':[0,.5],'row-resize':[.5,0]}
let drag
function begin(e,x,y){
 if(e.button!==0)return
 const area=e.currentTarget.closest('.trial').getBoundingClientRect()
 drag={id:e.pointerId,x,y,area,startX:e.clientX,startY:e.clientY,...{initial:{...box}}}
 e.currentTarget.setPointerCapture(e.pointerId)
}
function move(e){
 if(drag?.id!==e.pointerId)return
 const {area,initial,x,y,startX,startY}=drag
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 const dx=(e.clientX-startX)*100/area.width,dy=(e.clientY-startY)*100/area.height
 if(x==null){box.x=clamp(initial.x+dx,5,95-box.w);box.y=clamp(initial.y+dy,8,92-box.h);return}
 if(x===1)box.w=clamp(initial.w+dx,34,95-box.x)
 if(y===1)box.h=clamp(initial.h+dy,36,92-box.y)
 if(x===0){box.x=clamp(initial.x+dx,5,initial.x+initial.w-34);box.w=initial.x+initial.w-box.x}
 if(y===0){box.y=clamp(initial.y+dy,8,initial.y+initial.h-36);box.h=initial.y+initial.h-box.y}
}
</script>
<template>
<section class="rounded-xl border-2 border-slate-900 bg-white p-4 text-sm font-bold grid gap-4">
<label class="flex gap-3 items-center"><MatriqSwitch v-model="enabled"/>Gunakan kursor Sunburst pada perangkat ini</label>
<template v-if="enabled">
<label class="flex gap-3 items-center"><MatriqSwitch v-model="animated"/>Animasi kursor</label>
<div class="flex gap-3 items-center flex-wrap">Ukuran kursor
<button v-for="n in [24,32,40]" :aria-pressed="n===size" class="border rounded-lg px-3 py-2" :class="{'bg-yellow-300':size===n}" @click="size=n">{{n}} px</button></div>
<details><summary>Pratinjau 30 kursor</summary>
<p class="my-3 font-normal">Arahkan mouse ke ikon. Tarik kotak atau tepinya untuk mencoba gerakan dan ukuran.</p>
<div class="grid gap-2 grid-cols-[repeat(auto-fit,minmax(92px,1fr))]">
<div v-for="(item,key) in registry" :key="key" :data-tool-cursor="key" class="border rounded-lg grid justify-items-center text-xs p-2 text-center select-none">
<img draggable="false" :src="'/cursors/'+item.file" alt="" :width="size" :height="size"/>{{item.label}}</div>
</div>
<div class="trial" @pointermove="move" @lostpointercapture="drag=null">
<div class="sample" data-tool-cursor="move" :style="{left:box.x+'%',top:box.y+'%',width:box.w+'%',height:box.h+'%'}" @pointerdown="begin($event)">
Geser
<span v-for="([x,y],name) in edges" :key="name" :data-tool-cursor="name" :style="{left:x*100+'%',top:y*100+'%'}" @pointerdown.stop="begin($event,x,y)"/>
</div>
</div>
<button class="underline" @click="Object.assign(box,{x:25,y:25,w:50,h:50})">Atur ulang kotak</button>
</details>
</template>
</section>
</template>
<style scoped>
.trial{position:relative;height:190px;background:var(--learn-bg);border-radius:1rem;margin:1rem 0;user-select:none}
.sample{position:absolute;display:grid;place-items:center;border:2px solid #285bff;border-radius:10px;background:var(--learn-surface);cursor:move;touch-action:none}
.sample span{position:absolute;translate:-50% -50%;width:18px;height:18px;border:2px solid #151b45;border-radius:6px;background:#ffc443;touch-action:none}
</style>
