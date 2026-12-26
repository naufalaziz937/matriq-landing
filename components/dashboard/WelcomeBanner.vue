<template>
  <div class="flex min-w-0 items-center justify-between pt-1 select-none">
    <div class="min-w-0">
      <h1 class="mt-1 truncate text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Halo{{ name ? ', ' + name : '' }}
      </h1>
      <p class="text-slate-500 text-sm font-medium mt-1">
        Lihat target hari ini atau lanjutkan latihan.
      </p>
    </div>

    <!-- Enthusiastic Waving Mascot -->
    <div class="relative hidden h-24 w-32 shrink-0 md:block">
      <img
        src="/mascot/16.svg"
        alt="MatrIQ mascot"
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-35 w-auto transform transition-transform group-hover:scale-110 duration-300 drop-shadow-md"
      />
      <img
        src="/mascot/15.svg"
        alt="waving hand"
        class="absolute right-0 top-3 h-24 w-auto"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  name?: string;
}>();
</script>
