<script setup lang="ts">
const props = withDefaults(defineProps<{ page:number, size:number, total?:number, count?:number, sizes?:number[], busy?:boolean, more?:boolean }>(),{ more:undefined })
const emit = defineEmits<{ change:[page:number], resize:[size:number] }>()
const last = computed(() => props.total == null ? null : Math.max(1,Math.ceil(props.total/props.size)))
const pages = computed(() => {
  if (!last.value) return [props.page]
  const start = Math.max(1,Math.min(props.page-2,last.value-4))
  return Array.from({length:Math.min(last.value,5)},(_,i)=>start+i)
})
const jump = ref<number>()
watch(()=>props.page,()=>{jump.value=undefined})
function go(n?:number) {
  if (!props.busy && n && Number.isInteger(n) && n>0 && (!last.value || n<=last.value) && n!==props.page) emit('change',n)
}
</script>
<template>
  <nav class="mq-pages" aria-label="Halaman hasil" :aria-busy="busy">
    <span role="status">
      <template v-if="total != null">{{ total ? (page-1)*size+1 : 0 }}–{{ Math.min(page*size,total) }} dari {{ total }} hasil</template>
      <template v-else>Halaman {{ page }} · {{ count }} hasil</template>
    </span>
    <label v-if="sizes">Per halaman
      <select v-app-select aria-label="Per halaman" :value="size" :disabled="busy" @change="emit('resize', Number(($event.target as HTMLSelectElement).value))">
        <option v-for="n in sizes" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
    <div class="steps">
      <button type="button" aria-label="Halaman sebelumnya" :disabled="page<=1 || busy" @click="go(page-1)">←</button>
      <button v-for="n in pages" :key="n" type="button" :aria-label="'Halaman '+n" :aria-current="n===page?'page':undefined" :aria-disabled="busy || n===page" @click="go(n)">{{ n }}</button>
      <button type="button" aria-label="Halaman berikutnya" :disabled="busy || (last ? page>=last : !(more ?? ((count || 0)>=size)))" @click="go(page+1)">→</button>
    </div>
    <div v-if="last && last>5" class="steps">
      <label>Ke halaman
        <input v-model.number="jump" type="number" inputmode="numeric" min="1" :max="last" :disabled="busy" @keydown.enter.prevent="go(jump)">
      </label>
      <button type="button" :disabled="busy || !jump || jump<1 || jump>last || !Number.isInteger(jump)" @click="go(jump)">Buka</button>
    </div>
  </nav>
</template>
