<script setup>
import { worlds } from './story'
import { pen,motif,ink,paper,gold } from './ink'
const props=defineProps({code:String,kind:String,time:Number,energy:Number,small:Boolean,mini:Boolean})
const canvas=ref()
let observer,w,h,last=-1
function resize(){
 const c=canvas.value
 if(!c)return
 w=c.clientWidth;h=c.clientHeight
 const dpr=Math.min(devicePixelRatio,props.small?2:1.5,Math.sqrt(2600000/Math.max(w*h,1)))
 c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)
 c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)
 paint()
}
function paint(){
 const c=canvas.value?.getContext('2d')
 if(!c||!w||!h)return
 const t=props.time||0
 const {line,type,oval,box,star,group}=pen(c)
 const [deep,accent,,symbols]=worlds[props.code]
 c.clearRect(0,0,w,h)
 if(props.small){
   group(w/2,h/2,0,Math.min(w/320,h/265),()=>motif(c,props.code,t))
   return
 }
 const x=w/2,y=h/2,r=Math.hypot(w,h)*.54,k=props.kind,e=props.energy||0
 const color=k==='intro'||k==='end'?'#183fc0':k==='hold'?ink:deep
 box(0,0,w,h,color)
 c.save()
 if(k==='reveal'||k==='hold'||k==='intro'||k==='end'||k==='identity'){
   group(x,y,t*(k==='hold'?.08+e*.16:.045),1,()=>{
     c.globalAlpha=k==='hold'?.04+e*.24:.14
     for(let i=0;i<20;i++)group(0,0,i*Math.PI/10,1,()=>line([0,0,r,-r*.07,r,r*.024],accent,0,k==='intro'?paper:accent))
   })
 }
 c.globalAlpha=.22
 if(props.code==='PK'){
   for(let j=-1;j<w/62;j++)line([j*62+t*9%62,0,j*62+t*9%62,h],accent,1)
   for(let j=-1;j<h/62;j++)line([0,j*62+t*9%62,w,j*62+t*9%62],accent,1)
 }else if(props.code==='PM'){
   for(let i=0;i<4;i++)group(i%2?w:0,i<2?0:h,t*.17,1,()=>{
     for(let j=1;j<8;j++)line([0,-43*j,43*j,0,0,43*j,-43*j,0,0,-43*j],accent,2)
   })
 }else if(props.code==='PU'||props.code==='PPU'){
   for(const side of [0,w])for(let i=0;i<9;i++){
     const point=j=>[side+Math.sin(j*3+t*.33)*w*.19,j*h/8]
     line([...point(i),...point(i+1),...point(i+2)],accent,3)
     oval(...point(i),8,8,accent)
     group(...point(i),0,1,()=>star(0,0,8+6*Math.cos(i-t*3),paper))
   }
 }else if(props.code==='LIP'){
   for(let i=0;i<7;i++)group(i%2?w:0,(i/7*h+t*34)%(h+220)-110,Math.sin(t*.4+i)*.6,1,()=>{
     box(-110,-110,220,220,paper)
     box(-94,-25,188,22,gold)
     ;['Setelah hujan reda,','air meresap ke tanah.','Akar menyerap air','untuk dibawa ke daun.'].forEach((label,j)=>type(label,0,-44+30*j,18,ink,184,'Georgia'))
   })
 }else if(props.code==='PBM'){
   for(let i=-1;i<10;i++)line([0,i*h/8+t*15%80,w,i*h/8+t*15%80-w*.09],gold,3)
 }else {
   for(let i=0;i<5;i++)group(x,y,-.5+t*.04,1,()=>oval(0,0,r,r*(.3+i*.13),null,3,accent))
   group(x,h*.17,-.11,1,()=>type('What does the evidence suggest?',0,0,Math.min(46,w*.045),paper,w*.85,'Georgia'))
 }
 if(k==='reveal'){
   const burst=1-Math.pow(1-Math.min(1,t/1.2),3)
   for(let j=0;j<(props.mini?14:32);j++){
     const a=j*2.4
     c.globalAlpha=(1-burst)*.85
     star(x+Math.sin(a)*x*burst,y+Math.cos(a)*y*burst,8+j%17,j%2?gold:paper)
   }
 }
 const n=props.mini?12:22
 for(let i=0;i<n;i++){
   const a=i*2.4+t*.13, radius=(.6+(i%6)*.08)*(1-.52*e)
   const px=x+Math.cos(a)*x*radius,py=y+Math.sin(a)*y*radius
   c.globalAlpha=(.26+.12*Math.sin(i+t))*(py>h*.55&&py<h*.8?.5:1)
   group(px,py,.28*Math.sin(t+i),1,()=>{
     if(k==='hold'&&e<.32||i%3===0)star(0,0,9+i%13,gold)
     else if(k==='reveal'||k==='identity'||k==='hold'){
       const label=symbols[i%symbols.length]
       const size=Math.min(54,w*.057)*(1+i%3*.22)
       if(props.code==='PBM'&&i%2&&label!=='Namun,'){
         type(({risiko:'resiko',praktik:'praktek',aktivitas:'aktifitas',izin:'ijin'})[label]||'Namun',0,-size,size,accent)
         line([-size*1.6,-size,size*1.6*Math.sin(t),-size],paper,4)
       }
       type(props.code==='LBE'?label.slice(0,1+Math.floor((t+i)%5*5)):label,0,0,size,accent,w*.28,'Georgia')
     }else type(['×','∑','π','?','+'][i%5],0,0,22+i*2,paper)
   })
 }
 c.restore()
}
onMounted(()=>{resize();observer=new ResizeObserver(resize);observer.observe(canvas.value)})
watch(()=>[props.code,props.kind],paint)
watch(()=>[props.time,props.energy],()=>{
 if(last<0||props.time<last||Math.abs(props.time-last)>=(props.mini?.05:.016)||props.energy){paint();last=props.time}
})
onBeforeUnmount(()=>observer?.disconnect())
</script>
<template><canvas ref="canvas" aria-hidden="true" class="world"/></template>
<style scoped>.world{display:block;width:100%;height:100%;pointer-events:none}</style>
