<script setup>
import { ArrowLeft, X } from 'lucide-vue-next'
function review() {
  const section = document.getElementById('review')
  section?.focus({preventScroll:true})
  section?.scrollIntoView()
}
</script>
<template>
  <nav aria-label="Hasil latihan" class="flex flex-wrap items-center gap-2">
    <NuxtLink replace to="/practice" class="inline-flex min-h-11 items-center gap-1 font-bold"><ArrowLeft :size="18"/>Kembali ke Latihan</NuxtLink>
    <button type="button" class="learning-action order-last sm:order-none" @click="review">Review Jawaban</button>
    <NuxtLink replace to="/practice" aria-label="Tutup hasil latihan" class="ml-auto grid size-11 place-items-center rounded-xl border-2 border-blue-950 bg-white"><X :size="20"/></NuxtLink>
  </nav>
</template>
