<script setup>
const props=defineProps({text:String,math:Boolean})
const tokens=computed(()=>String(props.text||'').split(/(\$\$[^$]+\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g))
const Formula=defineAsyncComponent(()=>import('./Formula.vue'))
const Chart=defineAsyncComponent(()=>import('../quiz/KilatPrompt.vue'))
const table=computed(()=>{
 const lines=(props.text||'').split(/\r?\n/)
 const start=lines.findIndex(line=>/^\s*\|.+\|\s*$/.test(line))
 if(start<0)return
 const rows=[]
 let end=start
 while(end<lines.length&&/^\s*\|.+\|\s*$/.test(lines[end])){
   const cells=lines[end++].trim().slice(1,-1).split('|').map(v=>v.trim())
   if(cells.length<2||rows.length&&cells.length!==rows[0].length)return
   if(!cells.every(v=>/^:?-{3,}:?$/.test(v)))rows.push(cells)
 }
 if(rows.length>1)return {rows,before:lines.slice(0,start).join('\n'),after:lines.slice(end).join('\n')}
})
</script>
<template>
<Chart v-if="text?.startsWith('Grafik batang · ')" :text="text" review/>
<span v-else-if="table" class="reading block">
<RichText v-if="table.before" :text="table.before"/>
<span role="table" tabindex="0" class="my-3 block max-w-full overflow-x-auto">
<span class="table w-full border-collapse">
<span v-for="(row,i) in table.rows" :key="i" role="row" class="table-row">
<span v-for="(cell,j) in row" :key="j" :role="i?'cell':'columnheader'" class="table-cell border border-blue-300 p-2" :class="{'bg-blue-100 font-bold text-blue-950':!i}"><RichText :text="cell"/></span>
</span></span></span>
<RichText v-if="table.after" :text="table.after"/>
</span>
<span v-else class="reading"><Formula v-if="math&&tokens.length===1&&text?.includes('\\')" :source="text"/>
<template v-else v-for="(t,i) in tokens" :key="i"><Formula v-if="i%2" :source="t.slice(t.startsWith('$$')||t.startsWith('\\')?2:1,t.startsWith('$$')||t.startsWith('\\')?-2:-1)"/><template v-else>{{t}}</template></template></span>
</template>
<style scoped>.reading{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;max-width:72ch;min-width:0}</style>
