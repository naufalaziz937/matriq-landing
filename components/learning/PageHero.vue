<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, required: true },
  mascot: { type: String, default: 'belajar' },
});
</script>

<template>
  <header class="learning-card learning-hero learning-enter">
    <div class="min-w-0">
      <h1>{{ title }}</h1>
      <p class="mt-2 max-w-xl text-sm text-slate-600">{{ description }}</p>
      <div v-if="$slots.actions" class="mt-4 flex flex-wrap items-center gap-2"><slot name="actions" /></div>
    </div>
    <div v-if="$slots.right" class="flex flex-wrap items-center gap-3 sm:justify-end"><slot name="right" /></div>
    <img v-else :src="`/mascot/${mascot}.svg`" width="128" height="128" alt="" />
  </header>
</template>
