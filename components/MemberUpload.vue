<script setup>
import { Camera, Upload, X } from 'lucide-vue-next';
const props = defineProps({ photo: Boolean, compact: Boolean, busy: Boolean, label: String });
const file = defineModel({ default: null });
const emit = defineEmits(['selected', 'invalid']);
const input = ref(null);
const error = ref('');
const dragging = ref(false);
const accept = computed(() => props.photo ? 'image/jpeg,image/jpg,image/png,image/webp' : '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt');
const limit = computed(() => props.photo ? 5 : 20);
const metadata = computed(() => {
  const f = file.value;
  return f ? [f.name, f.name.split('.').pop().toUpperCase(), Math.ceil(f.size / 1024) + ' KB'].join(' · ') : '';
});
function choose(files) {
  dragging.value = false;
  if (props.busy || !files?.length) return;
  const candidate = files[0];
  const type = props.photo ? candidate.type : '.' + candidate.name.split('.').pop().toLowerCase();
  error.value = '';
  if (files.length !== 1) error.value = 'Pilih satu berkas saja.';
  else if (!accept.value.split(',').includes(type)) error.value = props.photo ? 'Pilih foto JPG, PNG atau WEBP.' : 'Pilih dokumen PDF, Office atau TXT.';
  else if (candidate.size > limit.value * 1024 * 1024) error.value = 'Ukuran maksimal ' + limit.value + ' MB.';
  else if (!candidate.size) error.value = 'Berkas kosong. Pilih berkas lain.';
  input.value.value = '';
  if (error.value) { file.value = null; emit('invalid',error.value); return; }
  file.value = candidate;
  emit('selected', candidate);
}
</script>

<template>
  <div class="min-w-0 text-sm" :aria-busy="busy"
    @dragover.prevent="dragging=true" @dragleave="dragging=false" @drop.prevent="choose($event.dataTransfer.files)">
    <input ref="input" hidden type="file" :accept="accept" :disabled="busy" @change="choose($event.target.files)" />
    <button type="button" :aria-label="label" :disabled="busy" @click="input.click()"
      class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold text-blue-700 hover:bg-blue-50"
      :class="[dragging ? 'border-blue-600 bg-blue-50' : 'border-blue-100 bg-white', compact ? 'size-11 shadow-sm' : 'w-full border-dashed px-3 py-3']">
      <component :is="photo ? Camera : Upload" class="size-4 shrink-0" aria-hidden="true" />
      <MatriqLoader v-if="busy" size="small" label="Mengunggah" />
      <span v-else-if="!compact">{{ label }}</span>
    </button>
    <div v-if="!compact" class="mt-1">
      <p v-if="error" role="alert" class="break-words p-2 text-xs text-rose-700">{{ error }}</p>
      <div v-else-if="file" class="flex items-center gap-2 text-xs text-slate-600" role="status">
        <span class="min-w-0 flex-1 break-words p-1">{{ busy ? 'Mengunggah ' : '' }}{{ metadata }}</span>
        <button v-if="!busy" type="button" class="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-blue-50" :aria-label="compact ? 'Tutup informasi foto' : 'Hapus pilihan berkas'" @click="file=null"><X class="size-4" /></button>
      </div>
    </div>
  </div>
</template>
