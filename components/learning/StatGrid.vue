<script setup>
defineProps({ items: { type: Array, required: true } });
const tones = ['blue', 'yellow', 'orange'];
</script>

<template>
  <dl class="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
    <div v-for="(item, index) in items" :key="item.label" class="learning-card flex flex-col gap-2">
      <span class="grid size-8 place-items-center rounded-xl" :class="`learning-tone-${tones[index % tones.length]}`">
        <component :is="item.icon" class="size-4" aria-hidden="true" />
      </span>
      <dt class="text-xs font-semibold leading-snug text-slate-600">{{ item.label }}</dt>
      <dd class="text-lg font-extrabold tabular-nums leading-tight sm:text-xl">{{ item.value }}</dd>
    </div>
  </dl>
</template>
