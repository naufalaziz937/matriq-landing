<script setup>
import {Download,X,Check,Archive,Trash2,Send} from 'lucide-vue-next'
const props=defineProps({rows:Array,resource:String,scope:Object,admin:Boolean,request:Function,loading:Boolean,local:Boolean,actions:Array})
const emit=defineEmits(['done'])
const {$appDialog}=useNuxtApp()
const selection=ref(new Map()),pending=ref(false),error=ref(''),across=ref(false)
const count=computed(()=>selection.value.size)
const all=computed(()=>!!props.rows.length&&props.rows.every(r=>selection.value.has(r.id)))
const scopeKey=computed(()=>JSON.stringify(props.scope))
let epoch=0
function clear(){epoch++;selection.value=new Map();across.value=false;error.value=''}
watch(scopeKey,clear,{flush:'sync'})
function toggle(row,on){
 if(pending.value)return
 if(on)selection.value.set(row.id,{id:row.id,version:row.version})
 else selection.value.delete(row.id)
 across.value=false
}
const labels={active:'Aktifkan',draft:'Nonaktifkan',delete:'Hapus',submit:'Ajukan',archive:'Arsipkan',export:'Ekspor',hide:'Sembunyikan'}
const actions=computed(()=>props.actions||(props.admin?['active','draft','export',...(props.resource==='paket'?['archive']:[]),'delete']:['submit','export','delete']))
async function run(action){
 if(pending.value||props.loading)return
 const stamp=epoch,scope={...props.scope},selected=[...selection.value.values()]
 pending.value=true;error.value=''
 try{
   if(action==='selection'){
     const rows=await props.request('selection',scope)
     if(rows&&stamp===epoch){selection.value=new Map(rows.map(({id,version})=>[id,{id,version}]));across.value=true}
     return
   }
   if(!selected.length)return
   const label=labels[action]
   const description=across.value?'Semua hasil filter di seluruh halaman':'Hanya item yang dicentang'
   if(!await $appDialog.confirm({title:label+' '+selected.length+' '+props.resource+'?',message:description+'. '+(action==='delete'?'Data yang dihapus tidak bisa dikembalikan.':action==='export'?'Unduh pilihan sebagai JSON.':'Perubahan berlaku untuk seluruh pilihan.'),confirmText:label})||stamp!==epoch)return
   const result=await props.request('bulk',{...scope,action,selected})
   if(!result||stamp!==epoch)return
   if(action==='export'){
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
     a.download='matriq-'+props.resource+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
   }else{clear();emit('done',selected.length)}
 }catch(e){error.value=e.data?.message||e.message||'Pilihan belum diproses.'}
 finally{pending.value=false}
}
defineExpose({toggle,has:id=>selection.value.has(id),clear})
</script>
<template>
<div class="bulk-tools py-2" v-if="rows.length||count">
<div class="bulk-row" :style="{'--actions':actions.length}">
<label class="inline-flex items-center gap-2"><input type="checkbox" class="size-5 accent-blue-800" :checked="all" :indeterminate="!all&&rows.some(r=>selection.has(r.id))" :disabled="pending||loading" @change="rows.forEach(r=>toggle(r,$event.target.checked))">Pilih halaman ini</label>
<button type="button" :disabled="pending||loading" @click="run('selection')">Pilih semua hasil</button>
<template v-if="count">
<strong aria-live="polite">{{count}} dipilih</strong>
<button v-for="action in actions" :key="action" type="button" :disabled="pending||loading" :class="{sun:action==='active'}" @click="run(action)">
<component :is="({active:Check,draft:Archive,archive:Archive,submit:Send,delete:Trash2,export:Download})[action]" :size="16"/>{{labels[action]}}
</button>
<button class="cancel" type="button" :disabled="pending" @click="clear"><X :size="16"/>Batalkan pilihan</button>
</template>
</div>
<p v-if="error" role="alert" class="text-red-800">{{error}}</p>
</div>
</template>
<style scoped>
.bulk-tools{font-size:.875rem;font-weight:700;container-type:inline-size;width:100%;min-width:0}
.bulk-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.bulk-tools .bulk-row label{display:inline-flex;align-items:center;gap:8px;font-size:inherit;min-height:44px;cursor:pointer}
.bulk-row strong{padding-inline:6px;color:#184bb5}
.bulk-tools button{display:inline-flex;align-items:center;gap:.35rem;border:1.5px solid #18305a;border-radius:.8rem;min-height:42px;padding:.45rem .75rem;background:white;color:#18305a;box-shadow:0 2px #18305a}
.bulk-tools button.sun{background:#ffdf71}
.bulk-tools button:disabled{opacity:.55}
.bulk-tools .bulk-row button{justify-content:center;min-width:0;min-height:44px;line-height:1.25}
.bulk-tools input{width:1.25rem;min-height:1.25rem;flex-shrink:0;margin:0;cursor:pointer}
@container (max-width: 1080px) {
  .bulk-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));row-gap:12px}
  .bulk-row .cancel{grid-row:1;grid-column:4}
  .bulk-row strong{text-align:center}
}
@container (min-width:721px) and (max-width:1080px) {
  .bulk-row:has(strong){grid-template-columns:repeat(calc(4 * var(--actions)),minmax(0,1fr))}
  .bulk-row:has(strong) > *{grid-column:span 4}
  .bulk-row:has(strong) :is(label,button:first-of-type,strong){grid-column:span var(--actions)}
  .bulk-row:has(strong) .cancel{grid-column:span var(--actions) / -1}
}
@container (max-width: 720px) {
  .bulk-row{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bulk-row .cancel{grid-row:2;grid-column:2}
  .bulk-row strong{text-align:left;padding:0}
  .bulk-tools .bulk-row button{padding:6px;font-size:13px}
  .bulk-row button:nth-last-child(2):nth-child(even){grid-column:1/-1}
}
</style>
