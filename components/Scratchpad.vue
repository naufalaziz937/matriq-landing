<script setup>
import {PenTool,Highlighter,Pencil,Eraser,Undo2,Redo2,X,Trash2} from 'lucide-vue-next'
const props=defineProps({storageKey:String})
function save(){
 if(props.storageKey)try{sessionStorage.setItem(props.storageKey,JSON.stringify(strokes))}catch{}
}
function restore(){
 pointer=null
 strokes.length=0;undone.length=0
 if(props.storageKey)try{strokes.push(...JSON.parse(sessionStorage.getItem(props.storageKey)||'[]'))}catch{}
 redraw()
}
onMounted(restore)
watch(()=>props.storageKey,restore)
const open=ref(false),paper=ref('grid'),pen=ref('#142c51'),width=ref(4),tool=ref('pen')
const canvas=ref(),launch=ref(),closeBtn=ref(),count=ref(0),future=ref(0)
const strokes=[],undone=[]
let pointer=null,stroke
function segment(s,a,b){
 const ctx=canvas.value.getContext('2d')
 ctx.globalCompositeOperation=s.erase?'destination-out':'source-over'
 ctx.lineCap='round';ctx.lineWidth=s.width;ctx.strokeStyle=s.color
 ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()
}
function redraw(){
 canvas.value.getContext('2d').clearRect(0,0,960,720)
 for(const s of strokes){
 if(s.clear){canvas.value.getContext('2d').clearRect(0,0,960,720);continue}
 for(let i=1;i<s.points.length;i++)segment(s,s.points[i-1],s.points[i])
 }
 count.value=strokes.length;future.value=undone.length
}
function point(e){
 const r=canvas.value.getBoundingClientRect()
 return [(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*720/r.height]
}
function down(e){
 if(pointer!==null||e.button!==0)return
 canvas.value.setPointerCapture(e.pointerId);pointer=e.pointerId
 const [x,y]=point(e)
 stroke={erase:tool.value==='eraser',color:tool.value==='highlighter'?pen.value+'40':pen.value,width:width.value*({pen:1,pencil:.5,highlighter:4,eraser:6}[tool.value]),points:[[x+.01,y]]}
 undone.length=0;future.value=0;strokes.push(stroke);count.value=strokes.length
 move(e)
}
function move(e){
 if(pointer!==e.pointerId)return
 const p=point(e);segment(stroke,stroke.points.at(-1),p);stroke.points.push(p)
}
function action(type){
 if(pointer!==null)return
 if(type==='clear'){strokes.push({clear:true});undone.length=0}
 else if(type==='undo'&&strokes.length)undone.push(strokes.pop())
 else if(type==='redo'&&undone.length)strokes.push(undone.pop())
 redraw();save()
}
function release(e){if(e.pointerId===pointer){pointer=null;save()}}
async function toggle(){
 open.value=!open.value;pointer=null
 await nextTick()
 if(open.value)closeBtn.value?.focus()
 else launch.value?.focus()
}
</script>
<template>
<button ref="launch" type="button" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-100 px-3 font-bold text-blue-950" :aria-expanded="open" @click="toggle"><Pencil :size="17"/>Coretan</button>
<Teleport to="body">
<aside v-show="open" aria-label="Kertas coretan" class="scratch" @keydown.esc="toggle">
<div class="flex items-center justify-between"><strong>Kertas coretan</strong><button ref="closeBtn" aria-label="Tutup coretan" @click="toggle"><X/></button></div>
<div class="flex flex-wrap items-center gap-1">
<button v-for="[id,label,icon] in [['pen','Pena',PenTool],['pencil','Pensil',Pencil],['highlighter','Stabilo',Highlighter],['eraser','Penghapus',Eraser]]" :key="id" :aria-label="label" :title="label" :aria-pressed="tool===id" @click="tool=id"><component :is="icon"/></button>
<button aria-label="Urungkan" :disabled="!count" @click="action('undo')"><Undo2/></button>
<button aria-label="Ulangi" :disabled="!future" @click="action('redo')"><Redo2/></button>
<button aria-label="Bersihkan" :disabled="!count" @click="action('clear')"><Trash2/></button>
<input v-model="pen" type="color" aria-label="Warna pena" @input="tool==='eraser'&&(tool='pen')">
<input v-model.number="width" type="range" min="2" max="18" aria-label="Ketebalan">
<select v-app-select v-model="paper" aria-label="Kertas"><option value="blank">Polos</option><option value="grid">Kotak</option><option value="lines">Garis</option></select>
</div>
<canvas ref="canvas" :data-tool-cursor="tool" width="960" height="720" :data-paper="paper" aria-label="Area menggambar" @pointerdown="down" @pointermove="move" @lostpointercapture="release"/>
</aside></Teleport>
</template>
<style>
.scratch{position:fixed;z-index:80;background:white;color:#142c51;bottom:0;right:0;width:100%;padding:.6rem .75rem max(.75rem,env(safe-area-inset-bottom));border:var(--ink-line);border-radius:1rem 1rem 0 0;max-height:62dvh;overflow:auto;overscroll-behavior:contain}
.scratch :is(button,input,select){display:grid;place-items:center;border:1px solid #97a7be;border-radius:.6rem;min-width:44px;height:44px}
.scratch input[type=range]{width:100px}
.scratch select{min-width:76px}
@media(max-width:1099px){body:has(.scratch:not([style*="display: none"])) main.member-ui{padding-bottom:65dvh}}
.scratch button[aria-pressed=true]{background:#ffda55}
.scratch button:disabled{opacity:.45}
.scratch canvas{display:block;width:min(100%,48dvh);margin:.45rem auto 0;touch-action:none;cursor:crosshair;background-size:20px 20px;outline:1px solid #a0b2cc}
.scratch canvas[data-paper=grid]{background-image:linear-gradient(#dbeafe 1px,transparent 1px),linear-gradient(90deg,#dbeafe 1px,transparent 1px)}
.scratch canvas[data-paper=lines]{background-image:linear-gradient(#cbdaf4 1px,transparent 1px)}
@media(min-width:1100px){
.scratch{width:33vw;right:1vw;top:15vh;bottom:auto;max-height:80dvh;border-radius:1rem;box-shadow:var(--press-shadow)}
body:has(.scratch:not([style*="display: none"])) main.member-ui{padding-right:35vw}
}
</style>
