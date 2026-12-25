<script setup>
const props=defineProps({rows:Array,resource:String,apply:Function,actions:Array,disabled:Boolean})
const bulk=ref(null)
async function request(op,{action,selected}){
 if(op==='selection') return props.rows
 const ids=new Set(selected.map(r=>r.id))
 const rows=props.rows.filter(r=>ids.has(r.id))
 if(rows.length!==selected.length)throw Error('Daftar berubah. Pilih ulang data.')
 if(action==='export')return rows
 return props.apply(action,rows)
}
</script>
<template>
<details v-if="rows.length" class="w-full text-sm text-blue-950">
 <summary class="cursor-pointer py-3 font-bold">Kelola beberapa {{resource}}</summary>
 <slot/>
 <BulkTools ref="bulk" :resource="resource" :rows="rows" :scope="{items:rows.map(r=>[r.id,r.version])}" :actions="actions" :request="request" :loading="disabled"/>
 <div class="max-h-72 overflow-auto divide-y">
  <label v-for="r in rows" :key="r.id" class="flex items-center gap-3 py-3 cursor-pointer break-words">
   <input type="checkbox" class="size-5 shrink-0 accent-blue-800" :disabled="disabled" :checked="bulk?.has(r.id)" @change="bulk.toggle(r,$event.target.checked)">
   <span class="min-w-0">{{ r.question || r.name || r.title }}</span>
   <span class="ml-auto">{{(r.enabled ?? r.published ?? r.active ?? r.is_active)?'Aktif':'Nonaktif'}}</span>
  </label>
 </div>
</details>
</template>
