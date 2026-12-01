<script setup>
defineProps({
  message: { type: String, required: true },
});
defineEmits(['retry']);
</script>

<template>
  <section role="alert" class="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
    <img src="/mascot/belajar.svg" alt="" width="48" height="48" class="shrink-0">
    <p class="min-w-0 flex-1 break-words">{{ message }}</p>
    <button type="button" class="rounded-xl border border-amber-300 bg-white px-3 py-2 font-semibold text-blue-800" @click="$emit('retry')">
      Coba Lagi
    </button>
  </section>
</template>
