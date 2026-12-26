const normalize = value => String(value || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const oneEdit = (a,b) => {
 if (Math.abs(a.length-b.length)>1) return false
 if(a.length>b.length) return oneEdit(b,a)
 let i=0
 while(i<a.length && a[i]===b[i]) i++
 if(i===a.length)return true
 if(a.length<b.length)return a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1) || (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2))
}
export function campusResults(rows,term='',type='',province='',route=''){
 const q=normalize(term)
 const matches=[]
 for(const item of rows){
  const info=item.direktori||{}
  if(type && (type==='PTKN'?!info.ptkn:item.jenis!==type))continue
  if(province && province!==item.provinsi_kode)continue
  if(route && !info.jalur?.includes(route))continue
  const names=[item.singkatan,item.nama,...(info.alias||[])].map(normalize)
  const fields=[...names,...[item.kota,item.provinsi,item.jenis,info.kode].map(normalize)]
  const score=!q?0:names.includes(q)?0:names.some(n=>n.startsWith(q))?1:fields.some(n=>n.includes(q))?2:
    q.length>=4 && q.length<100 && fields.some(n=>[n,...n.split(' ')].some(word=>oneEdit(q,word)))?3:4
  if(score<4)matches.push({item,score})
 }
 const direct=matches.some(m=>m.score<3)
 return matches.filter(m=>!direct||m.score<3).sort((a,b)=>a.score-b.score).map(m=>m.item)
}

let cache
export function invalidateDirectory(){cache=undefined}
export function directory(base){
 if(!cache||cache.base!==base||Date.now()>cache.until){
   const entry={base,until:Date.now()+60000,promise:$fetch(base+'/kampus').then(r=>r.data||[])}
   cache=entry
   entry.promise.catch(()=>{if(cache===entry)invalidateDirectory()})
 }
 return cache.promise
}
