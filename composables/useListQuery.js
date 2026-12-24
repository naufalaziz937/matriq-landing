// Each field has a default and a decoder. Unknown keys are discarded, except
// for navigation parameters owned by the parent (a tab or detail link).
export const listChoice=(values,initial='')=>[initial,v=>values.includes(v)?v:initial]
export const listNumber=(initial=1,max=10000)=>[initial,v=>/^\d+$/.test(v)&&Number(v)>=1&&Number(v)<=max?Number(v):initial]
export const listText=['',v=>v.length<=120&&!/[@\u0000-\u001f]|(?:bearer|password|token|secret)\s*[:= ]|[\w-]{24,}\.[\w-]{10,}/i.test(v)?v.trim():'']
export const listSubject=(initial='')=>[initial,v=>['PU','PPU','PBM','PK','LIP','LBE','PM'].includes(v.toUpperCase())?v.toUpperCase():initial]
export const listGroup=['',v=>['SAINTEK','SOSHUM','UNCLASSIFIED'].includes(v.toUpperCase())?v.toUpperCase():'']
export const listId=['',v=>/^[1-9]\d{0,8}$/.test(v)?v:'']
export function useListQuery(schema,read,restore,{keep=[],normalize=x=>x}={}){
 const router=useRouter(),route=useRoute(),path=route.path
 function decode(input){
   const out={}
   for(const [key,[fallback,parse]] of Object.entries(schema)){
     const value=input[key]
     out[key]=typeof value==='string'||typeof value==='number'?parse(String(value)):fallback
   }
   if(out.subject!=='LIP'&&'group' in out)out.group=''
   return normalize(out)
 }
 const encode=state=>{
   const q={}
   for(const k of keep)if(typeof route.query[k]==='string'&&route.query[k])q[k]=route.query[k]
   for(const [k,[fallback]] of Object.entries(schema)){
     const v=state[k]
     if(v!==fallback&&v!=null&&v!=='')q[k]=['subject','group'].includes(k)?String(v).toLowerCase():String(v)
   }
   return q
 }
 const signature=q=>JSON.stringify(Object.entries(q).sort())
 let self='',started=false
 function write(replace=false,values=read()){
   if(!import.meta.client||route.path!==path)return
   const query=encode(decode(values)),sig=signature(query)
   if(sig===signature(route.query))return
   self=sig
   return router[replace?'replace':'push']({path,query,hash:route.hash})
 }
 function init(){
   const state=decode(route.query)
   started=true
   write(true,state)
   return state
 }
 watch(()=>route.query,q=>{
   if(!started||route.path!==path)return
   if(signature(q)===self){self='';return}
   self=''
   const state=decode(q)
   write(true,state)
   restore(state)
 })
 return {init,write,reset:()=>restore(decode({})),decode}
}
