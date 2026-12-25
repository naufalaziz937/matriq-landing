// Field tuples bind URL codecs to writable refs, including Pinia-backed fields.
export function useBoundFilters(fields,changed=(_key)=>{},options={}){
 const keys=Object.keys(fields)
 const read=()=>Object.fromEntries(keys.map(k=>[k,fields[k][1].value]))
 let restoring=false,timer
 function apply(state){
   clearTimeout(timer)
   restoring=true
   try{for(const k of keys) fields[k][1].value=state[k]}
   finally{restoring=false}
 }
 const link=useListQuery(Object.fromEntries(keys.map(k=>[k,fields[k][0]])),read,state=>{
   const old=read()
   apply(state)
   if(keys.some(k=>String(old[k])!==String(state[k])))changed('route',old)
 },options)
 apply(link.init())
 for(const k of keys)watch(fields[k][1],(value,previous)=>{
   if(restoring||String(value)===String(previous))return
   clearTimeout(timer)
   const update=()=>{
     restoring=true
     try{
       if(k!=='page'&&fields.page&&options.resetPage?.(k)!==false)fields.page[1].value=1
       options.before?.(k)
     }finally{restoring=false}
     link.write(/search$/i.test(k))
     changed(k)
   }
   if(/search$/i.test(k))timer=setTimeout(update,350)
   else update()
 },{flush:'sync'})
 onBeforeUnmount(()=>clearTimeout(timer))
 return ()=>{link.reset();link.write()}
}
export const listDate=['',v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v)?v:'']
export const listPrivateSearch=['',v=>/\d{6}/.test(v)?'':listText[1](v)]
