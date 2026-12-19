<script setup>
import { NuxtLink } from "#components";
defineProps({ to: String, primary: Boolean });
</script>
<template>
  <component
    :is="to ? NuxtLink : 'button'"
    :type="to ? undefined : 'button'"
    :to="to"
    class="bank-action inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 font-label-sm text-label-sm transition-colors"
    :class="
      primary
        ? 'bg-primary-container text-white hover:bg-brand-700'
        : 'border border-primary-container text-primary-container hover:bg-pale-blue'
    "
    ><slot
  /></component>
</template>
