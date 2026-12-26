<script setup>
defineProps({ items:Array })
</script>
<template>
  <ol v-if="items?.length" class="mt-4 grid gap-3 sm:grid-cols-2">
    <li v-for="item in items" :key="item.priority" class="flex min-w-0 items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
      <CampusLogo :src="item.logo" :size="42" />
      <div class="min-w-0 break-words">
        <p class="text-xs font-bold text-blue-700">Pilihan {{ item.priority }}</p>
        <p class="mt-1 text-sm font-bold text-slate-800">{{ item.campus || 'Kampus tidak tersedia' }}</p>
        <p class="text-xs text-slate-600">{{ [item.level,item.program].filter(Boolean).join(' · ') || 'Prodi belum dipilih' }}</p>
      </div>
    </li>
  </ol>
  <p v-else class="mt-3 text-sm text-slate-500">Belum ada kampus pilihan.</p>
</template>
