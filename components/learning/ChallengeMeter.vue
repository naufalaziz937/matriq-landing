<script setup>
const props=defineProps({value:Number,max:Number,label:String})
const ratio=computed(()=>Math.min(100,Math.max(0,props.value*100/Math.max(1,props.max))))
</script>
<template><div class="track" role="progressbar" :aria-label="label" :aria-valuenow="Math.min(value,max)" :aria-valuemax="max" aria-valuemin="0"><div :class="{complete:ratio===100}" :style="{width:ratio+'%'}"/></div></template>
<style scoped>
.track{height:14px;background:#d9eaff;border:1px solid #8aa9da;border-radius:8px;overflow:hidden;margin:.7rem 0 1rem}
.track div{height:100%;background:#2057c7;border-radius:8px;transition:width .28s ease}
.track .complete{background:#14784e}
@media(prefers-reduced-motion:reduce){.track div{transition:none}}
</style>
