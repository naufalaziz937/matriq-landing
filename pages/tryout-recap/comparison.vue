<script setup>
import ScoreComparison from '~/components/learning/ScoreComparison.vue'
import {useStudentPage} from '~/composables/useStudentPage'
const {authorize,ready}=useStudentPage('tryout-recap')
onMounted(authorize)
</script>
<template>
<div class="learning-page space-y-4">
<NuxtLink to="/tryout-recap" class="font-bold text-blue-800">← Rekap Tryout</NuxtLink>
<h1>Bandingkan skor dan ekspor rekap</h1>
<ScoreComparison v-if="ready"/>
<MatriqLoader v-else size="large"/>
</div>
</template>
