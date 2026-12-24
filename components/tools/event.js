export const destinations={wrapped:'Matriq Wrapped',practice:'Latihan soal',quiz:'Quiz Kilat',roadmap:'Roadmap',play:'Main bersama'}
export function preset(){
 return {colors:['#ffce36','#ff7945','#fff7cf','#44caff'],width:3,speed:'normal',animated:true,icon:'spark',gradient:null,titleColor:null,textColor:null}
}
export function settings(item){
 return {internal:'',inactive:false,priority:0,year:0,destination:'wrapped',...preset(),icon:item.desktop||item.mobile?'media':'spark',...item.banner,colors:[...(item.banner?.colors||preset().colors)]}
}
function luminance(rgb){
 const c=rgb.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
 return c[0]*.2126+c[1]*.7152+c[2]*.0722
}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
export function palette(bg,b){
 const start=rgb(bg),end=rgb(b.gradient||bg)
 const light=Array.from({length:21},(_,i)=>luminance(start.map((v,j)=>v+(end[j]-v)*i/20)))
 const ratio=hex=>{
   const y=luminance(rgb(hex))
   return Math.min(...light.map(l=>(Math.max(l,y)+.05)/(Math.min(l,y)+.05)))
 }
 const fallback=['#101c45','#000000','#ffffff'].find(v=>ratio(v)>=4.5)
 const color=v=>fallback&&v&&ratio(v)>=4.5?v:fallback||'#ffffff'
 return {title:color(b.titleColor),text:color(b.textColor),shade:!fallback}
}
