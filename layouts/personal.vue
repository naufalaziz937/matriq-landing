<script setup>
import TopNavbar from '~/components/layout/TopNavbar.vue'
</script>
<template>
  <div class="min-h-screen bg-[#f6f8fe]">
    <TopNavbar personal />
    <main class="mx-auto max-w-5xl pb-16"><slot /></main>
  </div>
</template>
<style>
html:not([data-theme=dark]) body:has(header.personal) :is(.text-slate-400,.text-slate-500){color:#47566e}
</style>
