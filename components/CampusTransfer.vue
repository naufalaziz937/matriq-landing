<script setup>
import { useCampusesStore } from '~/stores/api/campuses'
const store=useCampusesStore(),emit=defineEmits(['changed'])
const busy=ref(false),message=ref(''),pending=ref([]),file=ref()
const fields=['nama','singkatan','jenis','kota','provinsi_kode','aktif','direktori']
const clean=x=>Object.fromEntries(fields.map(k=>[k,x[k]]))
const normal=s=>s.trim().toLowerCase()
async function catalog(){
 const rows=[]
 for(let page=1;;page++){
  const result=await store.request('/admin/campuses',{query:{page,limit:100}})
  rows.push(...result.data)
  if(page>=Number(result.pagination.total_pages||1))return rows
 }
}
async function run(task){
 busy.value=true
 message.value=''
 pending.value=[]
 try{await task()}catch(e){message.value=e.data?.message||e.message||'Gagal memproses katalog.'}
 finally{busy.value=false}
}
function download(){
 run(async()=>{
  const rows=(await catalog()).map(clean)
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}))
  link.download='matriq-kampus.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  message.value=rows.length+' kampus diekspor.'
 })
}
function preview(){
 const input=file.value.files[0]
 if(!input)return
 file.value.value=''
 run(async()=>{
  if(input.size>3000000)throw Error('Batas ukuran 3 MB.')
  const rows=JSON.parse(await input.text())
  if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error('Gunakan format ekspor dengan 1–1.000 kampus.')
  const old=await catalog(),seen=new Set(),changes=[]
  for(const [index,row] of rows.entries()){
   const fail=()=>{throw Error('Entri '+(index+1)+' tidak lengkap atau duplikat.')}
   if(!row||fields.slice(0,5).some(k=>typeof row[k]!=='string'||!row[k].trim())||typeof row.aktif!=='boolean'||!row.direktori||typeof row.direktori!=='object'||Array.isArray(row.direktori))fail()
   const body=clean(row),code=body.direktori.kode
   const hits=old.filter(x=>normal(x.nama)===normal(body.nama)||(code&&x.direktori.kode===code))
   const id=hits[0]?.id
   if(hits.length>1||(id&&seen.has(id)))fail()
   if(id)seen.add(id)
   const names=new Set([body.nama,body.singkatan,...(body.direktori.alias||[])].map(normal))
   if(code)names.add('#'+code)
   for(const key of names){if(seen.has(key))fail();seen.add(key)}
   if(!id||JSON.stringify(clean(hits[0]))!==JSON.stringify(body))changes.push({index:index+1,id,body})
  }
  pending.value=changes
  message.value=changes.length?(changes.filter(x=>!x.id).length+' baru, '+changes.filter(x=>x.id).length+' diperbarui. Perubahan disimpan per kampus.'):'Semua data sama.'
 })
}
function save(){
 const rows=pending.value
 run(async()=>{
  let count=0
  try{
   for(const row of rows){
    try{
     if(row.id)await store.updateCampus(row.id,row.body)
     else await store.createCampus(row.body)
     count++
    }catch(e){throw Error('Entri '+row.index+' gagal. '+count+' tersimpan. '+(e.data?.message||e.message))}
   }
   message.value=count+' kampus tersimpan.'
  }finally{if(count)emit('changed')}
 })
}
</script>
<template>
<div class="mb-4 flex flex-wrap items-center gap-3 text-sm text-on-surface">
<input ref="file" type="file" hidden accept=".json" @change="preview">
<button class="rounded-xl border border-outline-variant px-3 py-2 font-bold" :disabled="busy" @click="download">Ekspor JSON</button>
<button class="rounded-xl border border-outline-variant px-3 py-2 font-bold" :disabled="busy" @click="file.click()">Impor JSON</button>
<span role="status">{{busy?'Memproses katalog…':message}}</span>
<template v-if="pending.length"><button class="rounded-xl bg-blue-700 p-2 text-white" @click="save">Simpan impor</button><button @click="pending=[];message=''">Batal</button></template>
</div>
</template>
