<script setup>
import { Check, X } from 'lucide-vue-next'
defineOptions({inheritAttrs:false})
const props = defineProps({modelValue:{type:Boolean,default:undefined},checked:{type:Boolean,default:undefined}})
const emit = defineEmits(['update:modelValue','change'])
function change(event){
  emit('update:modelValue',event.target.checked)
  emit('change',event)
  const input=event.target
  nextTick(()=>{input.checked=!!(props.modelValue ?? props.checked)})
}
</script>
<template>
  <span class="mq-switch">
    <input v-bind="$attrs" type="checkbox" role="switch" :checked="!!(props.modelValue ?? props.checked)" @change="change">
    <span class="track" aria-hidden="true"><span class="knob"><Check :size="13"/><X :size="13"/></span></span>
  </span>
</template>
<style scoped>
.mq-switch{display:inline-grid;position:relative;vertical-align:middle;flex:none;width:48px;height:36px;place-items:center;margin-right:.35rem}
html body .mq-switch>input[type=checkbox]{position:absolute!important;inset:0!important;opacity:0!important;width:100%!important;height:100%!important;min-height:0!important;margin:0!important;z-index:1}
.track{box-sizing:border-box;display:flex;align-items:center;width:46px;height:26px;padding:2px;border:2px solid #151b45;border-radius:20px;background:#c4ccdb;box-shadow:2px 2px #151b45;transition:background .16s,transform .16s}
.knob{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;border:2px solid #151b45;color:#151b45!important;background:#fff7de;transition:transform .18s ease-out}
.knob svg{stroke:#151b45!important;stroke-width:3}
input:checked+.track{background:#78dcc2}
input:checked+.track .knob{transform:translateX(20px)}
input:checked+.track svg:last-child,input:not(:checked)+.track svg:first-child{display:none}
input:enabled:hover+.track{transform:translateY(-1px)}
input:enabled:active+.track{transform:translate(1px,2px);box-shadow:none}
input:disabled+.track{opacity:.55}
input:focus-visible+.track{outline:3px solid var(--focus,#285bff);outline-offset:3px}
html[data-theme=dark] .track{outline:1px solid #a2b0d3}
html[data-theme=dark] input:focus-visible+.track{outline:3px solid #ffc443}
@media(prefers-reduced-motion:reduce){.track,.knob{transition:none}}
@media(forced-colors:active){.track,.knob{border-color:ButtonText}}
</style>
