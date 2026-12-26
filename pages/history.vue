<script setup>
const route = useRoute()
await navigateTo({ path: '/profile', query: { opponent: route.query.u }, hash: '#matches' }, { replace: true })
</script>
<template><div /></template>
