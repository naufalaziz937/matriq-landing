<script setup>
const props = defineProps({ kind:String, label:String, current:String, file:File });
const emit = defineEmits(['choose','reset']);
const input = ref(null);
const problem = ref('');
const allowed = computed(() => props.kind === 'favicon' ? '.ico' : 'image/png,image/jpeg,image/webp');
function pick(file) {
  if (!file) return;
  problem.value = '';
  if (file.size > 2097152) { problem.value = 'Ukuran maksimal 2 MB.'; return; }
  if (!(props.kind === 'favicon' ? /\.ico$/i.test(file.name) : allowed.value.split(',').includes(file.type))) {
    problem.value = props.kind === 'favicon' ? 'Pilih file ICO.' : 'Pilih PNG, JPEG, atau WebP.';
    return;
  }
  emit('choose',file);
}
</script>
<template>
  <div class="min-w-0 rounded-xl border border-dashed border-blue-300 p-3" @dragover.prevent @drop.prevent="pick($event.dataTransfer.files[0])">
    <p class="font-semibold">{{ label }}</p>
    <p class="text-xs text-slate-600">{{ kind === 'favicon' ? 'ICO · 16×16, 32×32, atau 48×48 px' : 'PNG, JPEG, atau WebP' }} · Maksimal 2 MB</p>
    <input ref="input" type="file" :accept="allowed" hidden @change="pick($event.target.files[0]); $event.target.value = ''">
    <p v-if="file" class="mt-2 break-all text-xs">{{ file.name }} · {{ Math.ceil(file.size / 1024) }} KB · {{ file.type || 'ICO' }}</p>
    <p v-else class="mt-2 text-xs">{{ current ? 'Gambar kustom' : 'Gambar default' }}</p>
    <div class="mt-2 flex flex-wrap gap-2">
      <button type="button" class="rounded-xl bg-blue-50 px-2 py-1 text-sm font-semibold text-blue-800" @click="input.click()">{{ current || file ? 'Ganti gambar' : 'Pilih gambar' }}</button>
      <button v-if="current || file" type="button" class="rounded-xl border px-2 py-1 text-sm" @click="emit('reset')">Gunakan default</button>
    </div>
    <p v-if="problem" role="alert" class="mt-2 text-sm text-rose-700">{{ problem }}</p>
  </div>
</template>
