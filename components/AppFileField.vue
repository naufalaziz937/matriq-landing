<script setup>
import {Upload} from 'lucide-vue-next'
defineOptions({ inheritAttrs:false })
const names=ref(''), dragging=ref(false)
function describe(event){
  dragging.value=false
  names.value=Array.from(event.target.files, file=>file.name).join(', ')
}
</script>
<template>
  <span class="file-zone" :class="{dragging}">
    <Upload :size="18" aria-hidden="true"/>
    <span>Pilih berkas atau seret ke sini</span>
    <input type="file" @change="describe" v-bind="$attrs" @dragenter="dragging=true" @dragleave="dragging=false" @drop="dragging=false"/>
    <small v-if="names" role="status">{{names}}</small>
  </span>
</template>
<style scoped>
.file-zone{position:relative;display:flex;align-items:center;gap:.55rem;flex-wrap:wrap;padding:.75rem;min-height:46px;min-width:0;width:100%;border:2px dashed #56719c;background:#f3f7ff;color:#142c51;font-weight:700;border-radius:.8rem;overflow-wrap:anywhere}
.file-zone:focus-within,.file-zone.dragging{outline:3px solid #1d4ed8;outline-offset:2px;background:#fff3ba}
.file-zone:has(:disabled){opacity:.6}
.file-zone input[type=file]{position:absolute!important;inset:0;opacity:0;width:100%;height:100%;padding:0;margin:0;cursor:pointer}
.file-zone small{flex-basis:100%;min-width:0}
</style>
