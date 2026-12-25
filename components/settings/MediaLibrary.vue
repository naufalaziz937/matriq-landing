<script setup>
import { useAdminSettingsStore } from '~/stores/api/adminSettings'
const store = useAdminSettingsStore()
const props=defineProps({filters:Object})
const page = toRef(props.filters,'page')
const query = ref(props.filters.search)
let epoch=0
function restore(){
  query.value=props.filters.search
  if(props.filters.media==='open')load(page.value,null,true)
  else{epoch++;busy.value=false;result.value=null}
}
onMounted(restore)
watch(()=>[props.filters.media,props.filters.search,page.value],()=>{
  if(props.filters.media!==current.media||props.filters.search!==current.search||page.value!==current.page)restore()
})
let current={}
const result = ref(null)
const busy = ref(false)
const selected = ref(null)
const error = ref('')
const notice = ref('')
const button = 'rounded-xl bg-blue-50 px-3 py-2 font-semibold text-blue-800 disabled:opacity-50'

async function load(target, remove = null, restoring=false) {
  if (busy.value&&!restoring) return
  const ticket=++epoch
  const term=query.value.trim()
  busy.value = true
  error.value = notice.value = ''
  selected.value = null
  try {
    if (remove) {
      await store.request('/admin/media/' + remove, { method: 'DELETE' })
      notice.value = 'Gambar dihapus.'
      if (result.value.items.length === 1) target = Math.max(1, target - 1)
    }
    const response = (await store.request('/admin/media', { query: { q: term, page: target, limit: 6 } })).data
    if(ticket!==epoch)return
    result.value=response
    current={media:'open',search:term,page:target}
    Object.assign(props.filters,current)
  } catch (e) {
    if(ticket===epoch)error.value = e.data?.message || 'Media tidak dapat diakses. Coba lagi.'
  } finally { if(ticket===epoch)busy.value = false }
}
</script>
<template>
  <section class="mt-5 min-w-0 rounded-2xl border border-soft-blue p-4 text-sm">
    <button type="button" :class="button" :disabled="busy" @click="load(1)">{{ result ? 'Muat ulang media' : 'Buka pustaka media' }}</button>
    <form v-if="result" class="mt-3 flex flex-wrap gap-2" @submit.prevent="load(1)">
      <input v-model="query" aria-label="Cari media" placeholder="Jenis atau ID Cloudinary" maxlength="180" class="min-w-0 flex-1 rounded-xl border p-2">
      <button :class="button" :disabled="busy">Cari</button>
    </form>
    <p v-if="error" role="alert" class="mt-3 text-rose-700">{{ error }}</p>
    <p role="status" class="text-emerald-700">{{ notice }}</p>
    <div v-if="busy" class="mt-3 h-32 animate-pulse rounded-xl bg-blue-50"></div>
    <template v-else-if="result">
      <p v-if="!result.total" class="py-3">Tidak ada gambar yang cocok.</p>
      <div class="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <article v-for="item in result.items" :key="item.id" class="min-w-0 rounded-xl bg-slate-50 p-3">
          <img :src="item.url" :alt="item.kind" class="mb-2 h-28 w-full object-contain" loading="lazy" referrerpolicy="no-referrer">
          <strong>{{ item.kind }} · {{ Math.ceil(item.bytes/1024) }} KB</strong>
          <p class="my-2 break-all text-xs">{{ item.public_id }}</p>
          <button v-if="selected !== item.id" class="font-semibold text-rose-700" @click="selected = item.id">Hapus gambar</button>
          <div v-else class="flex flex-wrap gap-2">
            <p class="w-full">Hapus permanen dari Cloudinary?</p>
            <button :class="button" @click="selected = null">Batal</button>
            <button class="rounded-xl bg-rose-700 px-3 py-2 text-white" @click="load(page, item.id)">Ya, hapus</button>
          </div>
        </article>
      </div>
      <div v-if="result.total > 6" class="flex flex-wrap items-center gap-2">
        <button :class="button" :disabled="page === 1" @click="load(page-1)">Sebelumnya</button>
        {{ page }} / {{ Math.ceil(result.total/6) }}
        <button :class="button" :disabled="page*6 >= result.total" @click="load(page+1)">Berikutnya</button>
      </div>
    </template>
  </section>
</template>
