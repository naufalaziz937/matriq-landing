<script setup>
const props = defineProps({ src:[String,null], name:String, size:{type:Number,default:40} })
const failed = ref(false)
watch(() => props.src, () => failed.value = false)
const initial = computed(() => Array.from(props.name?.trim().replace(/^@/, '') || '?')[0].toUpperCase())
</script>
<template>
  <span class="mq-avatar" :style="{'--diameter':size+'px'}">
    <img v-if="src && !failed" :key="src" :src="src" :width="size" :height="size" decoding="async"
      :alt="'Foto profil ' + (name || '')" @error="failed=true">
    <span v-else aria-hidden="true">{{ initial }}</span>
  </span>
</template>
<style scoped>
.mq-avatar{display:inline-grid;place-items:center;vertical-align:middle;flex:none;width:var(--diameter);height:var(--diameter);border-radius:50%;overflow:hidden;border:2px solid #151b45;background:#78dcc2;color:#151b45!important;font-size:calc(var(--diameter)*.44);line-height:1;font-weight:900}
.mq-avatar img{width:100%;height:100%;object-fit:cover;display:block}
</style>
