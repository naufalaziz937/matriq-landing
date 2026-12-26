<script setup>
import { Building2 } from 'lucide-vue-next'
const props = defineProps({ src: String, size: { type: Number, default: 36 } })
const failed = ref(false)
const loaded = ref(false)
const url = computed(() => {
  try {
    const src = new URL(props.src)
    return src.protocol === 'https:' && !src.username && !src.password ? src.href : ''
  } catch { return '' }
})
watch(url, () => { failed.value = loaded.value = false }, { flush: 'sync' })
</script>
<template>
  <span aria-hidden="true" class="campus-logo" :style="{width:size+'px',height:size+'px'}">
    <Building2 v-if="!url || failed" :size="Math.round(size * .6)" />
    <img v-else :key="url" :class="{pending: !loaded}" :src="url" :width="size" :height="size"
      alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
      @load="loaded=true" @error="failed=true">
  </span>
</template>
<style scoped>
.campus-logo{display:inline-grid;place-items:center;flex:none;vertical-align:middle;border-radius:10px;background:white;border:1px solid #dbe5f7;color:#2453a4;padding:3px}
.campus-logo img{display:block;width:100%;height:100%;min-height:0;object-fit:contain}
.pending{background:#eef4ff;border-radius:6px}
</style>
