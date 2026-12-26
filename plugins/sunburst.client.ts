import registry from '~/utils/cursor-manifest.json'

type Shape=keyof typeof registry
const shapes=Object.keys(registry) as Shape[]
const fallback:Partial<Record<Shape,string>>={normal:'auto',selection:'crosshair',pen:'crosshair',pencil:'crosshair',eraser:'crosshair',highlighter:'crosshair'}
const source=new Map<Shape,Promise<string>>()
function svg(name:Shape){
 if(!source.has(name)) source.set(name,fetch('/cursors/'+registry[name].file).then(async r=>{
   if(!r.ok)throw Error('cursor')
   const raw=await r.text()
   if(!raw.startsWith('<svg'))throw Error('cursor')
   return raw
 }).catch(()=>{source.delete(name);return ''}))
 return source.get(name)!
}
function image(name:Shape,size:number,raw=''){
 const {hotspot,file}=registry[name]
 const point=hotspot.map(n=>Math.round(n*size/32)).join(' ')
 const path=raw?'data:image/svg+xml,'+encodeURIComponent(raw.replace('width="32" height="32"', 'width="'+size+'" height="'+size+'"')):'#'
 return 'url("'+(raw?path:'/cursors/'+file)+'") '+point+', '+(fallback[name]||name)
}
export default defineNuxtPlugin(nuxt=>{
 const enabled=useState('sunburst',()=>true),animated=useState('cursorAnimated',()=>true),size=useState('cursorSize',()=>32)
 try{
 enabled.value=localStorage.getItem('matriq.cursor')!=='system'
 animated.value=localStorage.getItem('matriq.cursor.motion')!=='off'
 const saved=Number(localStorage.getItem('matriq.cursor.size'))
 if([24,32,40].includes(saved))size.value=saved
 }catch{}
 const root=document.documentElement
 const supported=matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none)')
 const motion=matchMedia('(prefers-reduced-motion:no-preference)')
 const css=document.createElement('style')
 css.textContent=shapes.map(name=>'html[data-cursor=sunburst] body :is([data-tool-cursor="'+name+'"],.cursor-'+name+'):not(:disabled,[aria-disabled=true],.dragging,:where(.cursor-grab:active)){cursor:var(--sun-'+name+')!important}').join('\n')
 document.head.append(css)
 let generation=0,token=0,timer:number|undefined,active:HTMLElement|undefined
 const frames=new Map<string,string[]>()
 function stop(){
   token++
   clearTimeout(timer)
   active?.style.removeProperty('--sun-frame')
   active?.removeAttribute('data-sun-frame')
   active=undefined
 }
 function apply(){
   stop()
   frames.clear()
   const version=++generation
   const mode=enabled.value?'sunburst':'system'
   try{
     localStorage.setItem('matriq.cursor',mode)
     localStorage.setItem('matriq.cursor.motion',animated.value?'on':'off')
     localStorage.setItem('matriq.cursor.size',String(size.value))
   }catch{}
   root.dataset.cursor=supported.matches?mode:'system'
   if(!enabled.value||!supported.matches)return
   for(const name of shapes){
     const set=(raw='')=>root.style.setProperty('--sun-'+name,image(name,raw?size.value:32,raw))
     set()
     if(size.value!==32)void svg(name).then(raw=>{if(version===generation&&raw)set(raw)})
   }
 }
 async function animate(el:HTMLElement,name:Shape){
   const id=token
   const raw=await svg(name)
   if(!raw||id!==token||!el.isConnected)return
   const [x,y]=registry[name].hotspot
   const repeat=name==='wait'||name==='progress'
   if(!frames.has(name)){
     const steps=repeat?Array.from({length:24},(_,i)=>i*15):[1,2,3,2,1,0]
     frames.set(name,steps.map(n=>{
       const transform=name==='pointer'?'translate('+x+' '+y+') scale('+(1-n*.035)+') translate(-'+x+' -'+y+')':'rotate('+n+' '+x+' '+y+')'
       const frame=name==='progress'?raw.replace('scale(.43)','scale(.43) rotate('+n+' 16 16)'):raw.replace('>','><g transform="'+transform+'">').replace('</svg>','</g></svg>')
       return image(name,size.value,frame)
     }))
   }
   const sequence=frames.get(name)!
   active=el
   let i=0
   function tick(){
     if(id!==token)return
     if(!el.isConnected||(!repeat&&i===sequence.length)||document.hidden){stop();return}
     if(repeat&&i>0&&(!el.matches(':hover')||!el.matches('[data-tool-cursor="'+name+'"],.cursor-'+name+',[aria-busy=true],[role=progressbar],.mq-bones'))){stop();return}
     el.style.setProperty('--sun-frame',sequence[i++%sequence.length]!)
     if(i===1)el.dataset.sunFrame=name
     timer=window.setTimeout(tick,repeat?45:28)
   }
   tick()
 }
 function enter(e:PointerEvent){
   stop()
   if(!animated.value||!motion.matches||root.dataset.cursor!=='sunburst'||e.pointerType==='touch'||!(e.target instanceof Element))return
   const el=e.target.closest<HTMLElement>('[data-tool-cursor],button,a,input,select,textarea,[role=button],[aria-busy=true],[role=progressbar],.mq-bones,.cursor-wait,.cursor-progress')||e.target
   if(!(el instanceof HTMLElement)||el===document.body||el===root)return
   const style=getComputedStyle(el)
   const cursor=style.cursor
   const candidates:Shape[]=e.type==='pointerdown'?['pointer']:['wait','progress','normal']
   for(const name of candidates){
     if(cursor.includes('/cursors/'+name+'.svg')||(size.value!==32&&cursor.endsWith(', '+(fallback[name]||name)))){
       if(name!=='normal'||el.matches('[data-tool-cursor=normal],.cursor-default,main,section,article'))void animate(el,name)
       break
     }
   }
 }
 const events=new AbortController()
 const opts={signal:events.signal,capture:true}
 for(const event of ['pointerover','pointerdown'] as const)document.addEventListener(event,enter,opts)
 document.addEventListener('pointerout',stop,opts)
 // Focus changes between controls must not cancel the click animation.
 window.addEventListener('blur',stop,{signal:events.signal})
 supported.addEventListener('change',apply,opts)
 motion.addEventListener('change',stop,opts)
 watch([enabled,animated,size],apply,{immediate:true})
 nuxt.hook('page:start',stop)
 if(import.meta.hot)import.meta.hot.dispose(()=>{events.abort();stop();css.remove()})
})
