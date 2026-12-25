<script setup>
import { useAuthStore } from '~/stores/api/auth'
const url = defineModel({ type: String, default: '' })
const uploading = defineModel('uploading', { type: Boolean, default: false })
defineProps({ label: String })
const auth = useAuthStore(),
  baseURL = useRuntimeConfig().public.apiBase
const error = ref('')
async function upload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  e.target.value = ''
  if (file.size > 5242880) {
    error.value = 'Pilih gambar berukuran maksimal 5 MB.'
    return
  }
  const body = new FormData()
  body.append('image', file)
  uploading.value = true
  error.value = ''
  try {
    const res = await $fetch('/community-image', {
      baseURL,
      method: 'POST',
      body,
      headers: { Authorization: 'Bearer ' + auth.token },
      retry: 0,
      timeout: 25000,
    })
    url.value = res.data.url
  } catch (e) {
    error.value = e.data?.message || 'Gambar belum terunggah. Coba lagi.'
  } finally {
    uploading.value = false
  }
}
</script>
<template>
  <div class="stack">
    <div class="field">{{ label }} · PNG, JPG atau WebP hingga 5 MB
      <AppFileField :key="url" :label="'Pilih ' + label.toLowerCase()" accept="image/png,image/jpeg,image/webp"
        :busy="uploading" @change="upload" @clear="error = ''" />
    </div>
    <div v-if="url" class="line">
      <img :src="url" alt="Pratinjau" class="h-20 w-36 rounded-lg object-cover" /><button
        type="button"
        :disabled="uploading"
        @click="url = ''"
      >
        Lepas gambar
      </button>
    </div>
    <p v-if="uploading" role="status">Mengunggah gambar…</p>
    <CommunityState :error="error" />
  </div>
</template>
