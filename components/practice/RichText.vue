<script setup>
const props=defineProps({text:String,math:Boolean})
const tokens=computed(()=>String(props.text||'').split(/(\$\$[^$]+\$\$|\$[^$\n]+\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g))
const Formula=defineAsyncComponent(()=>import('./Formula.vue'))
</script>
<template>
<span class="reading"><Formula v-if="math&&tokens.length===1&&text?.includes('\\')" :source="text"/>
<template v-else v-for="(t,i) in tokens" :key="i"><Formula v-if="i%2" :source="t.slice(t.startsWith('$$')||t.startsWith('\\')?2:1,t.startsWith('$$')||t.startsWith('\\')?-2:-1)"/><template v-else>{{t}}</template></template></span>
</template>
<style scoped>.reading{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7;max-width:72ch;min-width:0}</style>
