<script setup>
import { subjectNames } from '~/utils/curriculum'
const props = defineProps({ subject: String, storageKey: String })
const Scratchpad = defineAsyncComponent(() => import('~/components/Scratchpad.vue'))
const Calculator = defineAsyncComponent(() => import('./Calculator.vue'))
const numeric = computed(() => {
  const name = props.subject?.trim().toUpperCase()
  return ['PK','PM','PU'].some(code => name === code || name === subjectNames[code].toUpperCase())
})
</script>
<template>
  <Calculator v-if="numeric"/>
  <Scratchpad :storage-key="storageKey"/>
</template>
