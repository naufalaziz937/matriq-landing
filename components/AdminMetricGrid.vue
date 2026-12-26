<script setup>
defineProps({
  items: { type: Array, required: true },
  loading: Boolean,
  format: { type: Function, default: value => value ?? '–' },
});
</script>

<template>
  <section class="grid min-w-0 gap-px overflow-hidden rounded-2xl border border-soft-blue bg-soft-blue"
    :aria-busy="loading">
    <div v-for="item in items" :key="item.label" data-reveal="scale"
      class="flex min-w-0 flex-col break-words bg-surface-white p-3 sm:px-4 sm:py-3.5">
      <div class="flex items-center gap-2" :class="{ 'flex-1': !item.note }">
        <span class="hidden size-7 shrink-0 place-items-center rounded-lg sm:grid" :class="item.tone">
          <component :is="item.icon" class="size-4" aria-hidden="true" />
        </span>
        <p class="font-body-sm text-body-sm font-semibold text-on-surface-variant">{{ item.label }}</p>
      </div>
      <div v-if="loading" class="mt-1 h-8 w-16 rounded-lg bg-surface-container" />
      <p v-else class="mt-1 font-headline-md text-headline-md tabular-nums text-on-surface">{{ format(item.value) }}</p>
      <p v-if="item.note" class="mt-1 text-xs leading-relaxed text-outline">{{ item.note }}</p>
    </div>
  </section>
</template>
