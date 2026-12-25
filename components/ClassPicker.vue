<script setup>
const props = defineProps({ room: Number, kind: String, label: String, optional: Boolean })
const value = defineModel()
const { api, error, busy } = useCommunity('/classroom')
const rows = ref([]),
  search = ref(''),
  page = ref(0)
let serial = 0,
  timer
async function load(n = 0) {
  const id = ++serial
  const op = ['members', 'tasks'].includes(props.kind) ? props.kind : 'catalog'
  const data = await api(op, {
    class: props.room,
    kind: props.kind,
    search: search.value,
    filter: 'approved',
    page: n,
  })
  if (data && serial === id) {
    rows.value = data
    page.value = n
  }
}
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => load(), 350)
})
onMounted(() => load())
onBeforeUnmount(() => clearTimeout(timer))
</script>
<template>
  <div class="stack">
    <label v-if="kind !== 'tasks'" class="field"
      >{{ label }}<input v-model="search" type="search" placeholder="Cari…" @keydown.enter.prevent="load()"
    /></label>
    <div v-if="kind === 'manual'">
      <strong>{{ value.length }} soal dipilih</strong>
      <label v-for="q in rows" :key="q.id" class="block py-2"
        ><input v-model="value" type="checkbox" :value="q.id" /> #{{ q.id }} {{ q.title }}</label
      >
    </div>
    <label v-else class="field"
      ><span v-if="kind === 'tasks'">{{ label }}</span>
      <select v-app-select v-model="value" :aria-label="label" :required="!optional">
        <option :value="0">{{ optional ? 'Semua / umum' : 'Pilih' }}</option>
        <option v-if="value && !rows.some((x) => (x.uid || x.id) === value)" :value="value">
          #{{ value }}
        </option>
        <option v-for="item in rows" :key="item.uid || item.id" :value="item.uid || item.id">
          {{ item.name || item.title }} #{{ item.uid || item.id }}
        </option>
      </select></label
    >
    <CommunityState
      :busy="busy" :ready="!!rows.length" @retry="load(page)"
      :error="error"
      :empty="rows.length ? '' : 'Tidak ada hasil untuk pilihan ini.'"
    />
    <CommunityPager :page="page" :count="rows.length" @change="load" />
  </div>
</template>
