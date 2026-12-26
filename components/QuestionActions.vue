<script setup lang="ts">
import { EllipsisVertical, Eye, Pencil, Trash2 } from 'lucide-vue-next'
defineProps<{label:string}>()
const emit=defineEmits<{select:[action:'view'|'edit'|'delete']}>()
const trigger=ref<HTMLButtonElement>()
const expanded=ref(false)
function choose(action:'view'|'edit'|'delete'){
  expanded.value=false
  trigger.value?.focus({preventScroll:true})
  emit('select',action)
}
</script>
<template>
  <button ref="trigger" class="mq-action-trigger" type="button" :aria-label="label"
    :aria-expanded="expanded" @click="expanded=!expanded"><EllipsisVertical :size="18" /></button>
  <FlyoutPanel v-model="expanded" :anchor="trigger" :label="label" :width="192" class="mq-row-actions">
    <button type="button" @click="choose('view')"><Eye :size="17"/> Lihat Detail</button>
    <button type="button" @click="choose('edit')"><Pencil :size="17"/> Edit</button>
    <button type="button" class="text-danger-rose" @click="choose('delete')"><Trash2 :size="17"/> Hapus</button>
  </FlyoutPanel>
</template>
