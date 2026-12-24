import {worlds} from './story.js'

export const paper='#fff9e8', ink='#101632', gold='#ffda46'
export function pen(c){
 function line(points,color=ink,w=5,fill){
   c.beginPath()
   for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 }
 function box(x,y,w,h,color,r=0,border=0,edge=ink){
   c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
   if(border){c.strokeStyle=edge;c.lineWidth=border;c.stroke()}
 }
 function oval(x,y,w,h,color,stroke=0,edge=ink){
   c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
   if(color){c.fillStyle=color;c.fill()}
   if(stroke){c.strokeStyle=edge;c.lineWidth=stroke;c.stroke()}
 }
 function type(label,x,y,size,color=ink,max=900,font='Arial',weight=1000){
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
   c.font=weight+' '+size+'px '+font+',sans-serif'
   c.fillText(label,x,y,max)
 }
 function star(x,y,r,color){
   line([x,y-r,x+r*.24,y-r*.22,x+r,y,x+r*.24,y+r*.22,x,y+r,x-r*.24,y+r*.22,x-r,y,x-r*.24,y-r*.22],color,0,color)
 }
 function group(x,y,a,scale,draw){
   c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);draw();c.restore()
 }
 c.lineCap='round';c.lineJoin='round'
 return {line,box,oval,type,star,group}
}

// Illustration coordinates are centred in a 320 × 260 artboard.
export function motif(c,code,t=0){
 const [deep,accent]=worlds[code]
 const {line,box,oval,type,star,group}=pen(c)
 const wave=Math.sin(t*2)
 function eyes(x,y){
   for(const dx of [-15,15])oval(x+dx,y,6,12,ink)
   c.beginPath();c.arc(x,y+9,12,0.3,2.84);c.strokeStyle=ink;c.lineWidth=4;c.stroke()
 }
 if(code==='PK')group(0,0,-.18+.06*wave,1,()=>{
   box(-77,-101,170,218,deep,23,7)
   box(-86,-111,170,218,paper,23,7)
   box(-66,-93,130,56,accent,10,5)
   eyes(0,-70)
   for(let i=0;i<12;i++){
     const x=-66+i%3*46,y=-23+Math.floor(i/3)*30
     box(x,y,38,25,i===Math.floor(t*4)%12?gold:i%3===2?accent:deep,6,3)
     type('789456123+0='[i],x+19,y+14,17,i%3===2||i===Math.floor(t*4)%12?ink:paper)
   }
   type('π',-112,35,49,paper);type('√',117,-52,60,gold)
 })
 if(code==='PM'){
   group(0,0,.22,1,()=>oval(0,0,143,48,null,5,paper))
   const points=Array.from({length:4},(_,i)=>[Math.cos(t*.7+i*Math.PI/2)*100,Math.sin(t*.7+i*Math.PI/2)*46])
   for(const i of [0,1,2,3].sort((a,b)=>points[a][1]-points[b][1])){
     const [x,y]=points[i],[u,v]=points[(i+1)%4]
     line([x,y-58,u,v-58,u,v+58,x,y+58],ink,5,i%2?accent:deep)
   }
   line(points.flatMap(([x,y])=>[x,y-58]),ink,6,paper)
   line([-122,87,-55,32,12,55,106,-81],gold,8)
   for(const [x,y] of [[-122,87],[-55,32],[12,55],[106,-81]])oval(x,y,9,9,gold,4)
 }
 if(code==='PU'){
   const nodes=[[-104,6],[-82,-45],[-52,-78],[-22,-85],[-26,-25],[-57,16],[-33,66],[-90,55]]
   for(const dir of [-1,1])group(0,0,0,1,()=>{
     c.scale(dir,1)
     for(const [x,y] of nodes)oval(x,y,32,32,accent,6)
     for(const [x,y] of nodes)oval(x,y,31,31,accent)
     for(const [a,b] of [[0,1],[1,2],[2,3],[3,4],[4,5],[5,7],[7,0],[6,5],[1,4]])line([...nodes[a],...nodes[b]],deep,4)
     nodes.forEach(([x,y],i)=>oval(x,y,10,10,i===Math.floor(t*4)%8?gold:paper,4))
   })
   group(0,68,0,1,()=>{oval(-22,0,44,44,null,6,paper);oval(22,0,44,44,null,6,gold)})
 }
 if(code==='PPU'){
   const words=['makna','arti','maksud','pesan']
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2+t*.38,x=108*Math.cos(a),y=91*Math.sin(a)
     line([0,0,x,y],paper,4)
     box(x-43,y-17,86,34,i%2?paper:gold,17,4)
     type(words[i],x,y+2,19,ink,72)
   }
   oval(0,0,54,54,accent,6);type('Aa',0,1,51,deep,90,'Georgia')
 }
 if(code==='PBM')group(-5,0,-.13,1,()=>{
   box(-98,-95,205,206,deep,9,5)
   box(-106,-104,205,206,paper,9,6)
   type('aktifitas',-12,-51,38,ink,160,'Georgia')
   line([-82,-45,-82+145*Math.min(1,t*2),-55], '#e42b19',6)
   box(-86,1,163,42,gold)
   type('aktivitas',-5,22,36,ink,155,'Georgia')
   line([-82,69,56,69],ink,4)
   group(95,-25,.48+.08*wave,1,()=>{
     box(-15,-78,30,135,accent,7,5);box(-15,-87,30,22,'#ff7585',5,4)
     line([-15,55,0,93,15,55],ink,5,paper);line([-5,79,0,93,5,79],ink,3,ink)
   })
 })
 if(code==='LIP'){
   for(const side of [-1,1]){
     c.save();c.scale(side,1)
     line([0,-53,126,-83,136,67,0,99],ink,6,accent)
     line([0,-63,118,-100,118,52,0,89],ink,5,paper)
     for(let i=0;i<6;i++)line([16,i*19-42,100,i*19-68],i===2?gold:deep,i===2?12:4)
     c.restore()
   }
   group(0,4,0,1,()=>{c.scale(Math.cos(t*2),1);line([0,-63,98,-104,98,44,0,89],ink,4,'#ffdec1')})
   group(35+wave*17,-8,0,1,()=>{line([28,30,86,92],ink,20);oval(0,0,45,45,gold,7);type('?',0,3,56)})
 }
 if(code==='LBE'){
   oval(0,0,105,105,accent,6)
   for(let i=0;i<3;i++)oval(0,0,Math.abs(Math.sin(t*.65+i*Math.PI/3))*103+1,104,null,4,deep)
   for(const y of [-51,0,51])line([-Math.sqrt(10000-y*y),y,Math.sqrt(10000-y*y),y],deep,4)
   group(0,0,-.24,1,()=>{
     box(-136,-34,272,70,paper,20,6)
     type('Read on!',0,4,50,deep,241,'Georgia')
     line([72,34,106,34,105,65],ink,4,paper)
   })
 }
 star(114,73,15+wave*5,paper);star(-122,-82,20-wave*5,gold)
}
