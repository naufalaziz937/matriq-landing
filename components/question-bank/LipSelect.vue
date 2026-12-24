<script setup lang="ts">
import { lipGroups } from '~/utils/lip'
defineProps<{ filter?:boolean; review?:boolean; label?:string }>()
const model = defineModel<string>()
</script>
<template>
  <select v-app-select v-model="model" :aria-label="label || 'Kelompok LIP'" :required="!filter" class="min-w-0 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 text-sm text-on-surface">
    <option v-if="!review" value="" :disabled="!filter">{{ filter ? 'Semua kelompok LIP' : 'Pilih kelompok' }}</option>
    <option v-for="g in lipGroups" :key="g.code" :value="g.code">{{g.name}} · {{g.description}}</option>
    <option v-if="filter || review" value="UNCLASSIFIED">Belum Dikategorikan</option>
  </select>
</template>
