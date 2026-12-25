<script setup>
import { Upload, RefreshCw, X } from 'lucide-vue-next'
defineOptions({ inheritAttrs: false })
const props = defineProps({
  accept: String, disabled: Boolean, multiple: Boolean, busy: Boolean,
  maxBytes: Number, label: { type: String, default: 'Pilih berkas' }
})
const emit = defineEmits(['change','clear'])
const input = ref()
const files = shallowRef([])
const previews = ref([])
const error = ref('')
const dragging = ref(false)
const description = useId()
const formats = computed(() => props.accept?.split(',').map(s => s.trim().toLowerCase()) ?? [])
function release() {
  for (const url of previews.value) if (url) URL.revokeObjectURL(url)
  previews.value = []
}
onBeforeUnmount(release)
function clear() {
  release()
  input.value.value = ''
  files.value = []
  error.value = ''
  input.value.focus()
  emit('clear')
}
function choose(event) {
  dragging.value = false
  const chosen = Array.from(event.target.files)
  if (!chosen.length) return
  error.value = ''
  if (!props.multiple && chosen.length > 1) error.value = 'Pilih satu berkas.'
  for (const file of chosen) {
    if (formats.value.length && !formats.value.some(f => f.startsWith('.') ? file.name.toLowerCase().endsWith(f) : f === file.type)) {
      error.value = 'Format tidak sesuai. Pilih ' + formats.value.join(', ') + '.'
    } else if (!file.size) error.value = 'Berkas kosong.'
    else if (props.maxBytes && file.size > props.maxBytes) error.value = 'Ukuran berkas melebihi batas.'
  }
  if (error.value) { event.target.value = ''; return }
  release()
  files.value = chosen
  previews.value = chosen.map(f => /^image\/(png|jpeg|webp)$/.test(f.type) ? URL.createObjectURL(f) : '')
  emit('change', event)
}
function drop(event) {
  dragging.value = false
  if (props.disabled || props.busy) return
  if (!props.multiple && event.dataTransfer.files.length > 1) { error.value = 'Pilih satu berkas.'; return }
  input.value.files = event.dataTransfer.files
  input.value.dispatchEvent(new Event('change', { bubbles: true }))
}
</script>
<template>
  <span class="file-field" :class="{ dragging }" @dragover.prevent="dragging=true" @dragleave="dragging=false" @drop.prevent="drop">
    <span class="file-zone">
      <component :is="files.length ? RefreshCw : Upload" :size="18" aria-hidden="true"/>
      {{ files.length ? 'Ganti berkas' : label }} <small>atau seret ke sini</small>
      <input v-bind="$attrs" ref="input" type="file" :aria-label="$attrs['aria-label'] || label" :accept="accept" :multiple="multiple" :disabled="disabled || busy"
        :aria-describedby="description" :aria-invalid="!!error" @change="choose" />
    </span>
    <span :id="description" aria-live="polite">
      <small v-for="(f,i) in files" :key="i" class="file-detail">
        <img v-if="previews[i]" :src="previews[i]" alt="Pratinjau lokal" width="48" height="48">
        <span>{{ f.name }} · {{ f.type || f.name.split('.').pop() }} · {{ Math.ceil(f.size/1024) }} KB</span>
      </small>
      <small v-if="error" role="alert">{{ error }}</small>
      <progress v-if="busy" aria-label="Mengunggah berkas" />
    </span>
    <button v-if="files.length" class="file-clear" type="button" :disabled="disabled || busy" @click.prevent="clear">
      <X :size="16" aria-hidden="true"/> Hapus pilihan
    </button>
  </span>
</template>
<style scoped>
.file-field{display:grid;gap:.35rem;min-width:0;max-width:100%;overflow-wrap:anywhere;color:var(--learn-ink)}
.file-zone,.file-detail,.file-clear{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;min-width:0}
.file-zone{position:relative;padding:.7rem;min-height:46px;border:2px dashed var(--mq-panel-outline);background:var(--learn-blue);border-radius:.75rem;box-shadow:2px 3px var(--mq-shadow);font-weight:750}
.file-zone:focus-within,.dragging .file-zone,.file-zone:hover{outline:2px solid var(--chart-blue);outline-offset:2px;border-style:solid}
.file-zone:has(:disabled){opacity:.6}
.file-zone input[type=file]{position:absolute!important;inset:0;opacity:0;width:100%;height:100%;padding:0;margin:0;cursor:pointer}
.file-detail{padding-top:.4rem}.file-detail img{height:48px;object-fit:cover;border-radius:.5rem}
.file-detail span{flex:1;min-width:0}.file-clear{justify-self:start;font-size:.8rem}
[role=alert]{color:var(--negative)}progress{max-width:100%;accent-color:var(--chart-blue)}
</style>
