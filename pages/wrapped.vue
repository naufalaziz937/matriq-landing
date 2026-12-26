<script setup>
import { useStudentPage } from '~/composables/useStudentPage'
import Wrapped from '~/components/tools/Wrapped.vue'
definePageMeta({layout:false})
const {ready,authorize}=useStudentPage('dashboard')
const route=useRoute()
onMounted(authorize)
</script>
<template>
  <div v-if="ready">
    <Wrapped :key="route.fullPath"/>
  </div>
</template>
