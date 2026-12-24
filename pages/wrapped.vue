<script setup>
import { useStudentPage } from '~/composables/useStudentPage'
import Wrapped from '~/components/tools/Wrapped.vue'
import '~/assets/css/study-tools.css'
definePageMeta({layout:'default'})
const {ready,authorize}=useStudentPage('dashboard')
const route=useRoute()
onMounted(authorize)
</script>
<template>
  <div v-if="ready" class="learning-page study-tools">
    <Wrapped :key="route.fullPath"/>
  </div>
</template>
