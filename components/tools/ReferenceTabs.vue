<script setup>
import {BookOpen,BookOpenText,Brain,Calculator,Globe2,Lightbulb,Shapes} from 'lucide-vue-next'
import {subjectNames,subjectCodes} from '~/utils/curriculum'
defineProps({subject:String})
defineEmits(['select'])
const icons={PU:Brain,PPU:Lightbulb,PBM:BookOpenText,PK:Calculator,LIP:BookOpen,LBE:Globe2,PM:Shapes}
</script>
<template>
<div class="reference-tabs" role="group" aria-label="Subtes">
  <button v-for="code in subjectCodes" :key="code" type="button" :title="subjectNames[code]"
    :aria-pressed="subject===code" @click="$emit('select',code);$event.currentTarget.scrollIntoView({block:'nearest',inline:'nearest'})">
    <component :is="icons[code]" :size="18" aria-hidden="true"/>{{code}}
  </button>
</div>
</template>
<style scoped>
.reference-tabs{display:flex;gap:.5rem;overflow-x:auto;padding:3px 3px 6px;scroll-snap-type:x proximity;scrollbar-width:thin}
.reference-tabs button{flex:1 0 auto;min-width:5rem;white-space:nowrap;padding-inline:.65rem;scroll-snap-align:start;transition:background .16s,transform .15s}
.reference-tabs button[aria-pressed=true]{background:#ffdf71;color:#162f66;border-color:#18305a;box-shadow:inset 0 -3px #e88418,0 2px #18305a}
</style>
