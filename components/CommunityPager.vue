<script setup>
defineProps({ page: Number, count: Number })
defineEmits(['change'])
</script>
<template>
  <MatriqPagination v-if="page || count >= 20" :page="page + 1" :size="20" :count="count" @change="$emit('change', $event - 1)" />
</template>
