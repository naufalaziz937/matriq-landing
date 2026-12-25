<script setup>
defineProps({ busy: Boolean, ready: Boolean, paging: Boolean, shape: String, error: String, notice: String, empty: String, onRetry: Function })
</script>
<template>
  <MatriqSkeleton v-if="busy" :shape="shape" :ready="ready" :paging="paging" />
  <p v-else-if="error" role="alert" class="bg-red-50 text-red-900 rounded-lg p-3">
    {{ error }} <button type="button" v-if="onRetry" @click="onRetry()">Coba lagi</button>
  </p>
  <p v-else-if="notice" role="status" class="rounded-lg bg-emerald-50 text-emerald-900 p-3">{{ notice }}</p>
  <p v-if="!busy && !error && empty" class="py-6 text-slate-600">{{ empty }}</p>
</template>
