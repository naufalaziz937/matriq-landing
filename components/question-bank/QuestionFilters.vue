<script setup>
import LipSelect from './LipSelect.vue'
import { subjectOptions as subtests } from '~/utils/curriculum'
import { lipGroup } from '~/utils/lip'
import { questionForms as forms, emptyQuestionFilters } from '~/utils/questionFilters'

const props = defineProps({ pagination:Object, filters: Object, topics: Array, loading: Boolean })
const emit = defineEmits(['change','reset'])
const categories = computed(() => {
  const { subtest, lip_group } = props.filters
  return props.topics.filter(c => (!subtest || c.subtest === subtest)
    && (subtest !== 'LIP' || !lip_group || lipGroup(c.name) === lip_group))
})
function reset() {
  if(props.pagination)return emit('reset')
  Object.assign(props.filters, emptyQuestionFilters())
  emit('change')
}
</script>

<template>
  <select v-app-select v-model="filters.subtest" aria-label="Filter subtes" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="filters.category='';filters.lip_group='';emit('change')"><option value="">Semua Subtes</option><option v-for="item in subtests" :key="item.code" :value="item.code">{{ item.label }}</option></select>
  <LipSelect v-if="filters.subtest==='LIP'" filter v-model="filters.lip_group" @update:model-value="filters.category='';emit('change')" />
  <select v-app-select v-model="filters.category" aria-label="Filter kategori" :disabled="loading || !categories.length" class="min-w-0 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm disabled:opacity-50" @change="emit('change')"><option value="">{{ loading || categories.length ? 'Semua Kategori' : 'Kategori belum tersedia' }}</option><option v-for="category in categories" :key="category.id ?? category.name" :value="String(category.id ?? category.name)">{{ category.name ?? category.nama }}</option></select>
  <select v-app-select v-model="filters.difficulty" aria-label="Filter kesulitan" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="emit('change')"><option value="">Semua Tingkat</option><option value="1">Fundamental</option><option value="2">Intermediate</option><option value="3">Advanced</option><option value="4">Mastery</option></select>
  <select v-app-select v-model="filters.question_type" aria-label="Filter bentuk soal" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="emit('change')"><option value="">Semua Bentuk</option><option v-for="(label, form) in forms" :key="form" :value="form">{{ label }}</option></select>
  <select v-app-select v-model="filters.status" aria-label="Filter status" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="emit('change')"><option value="">Semua Status</option><option value="active">Aktif</option><option value="draft">Draft</option><option value="review">Review</option><option value="rejected">Ditolak</option></select>
  <template v-if="pagination">
    <select v-app-select v-model="pagination.sort" aria-label="Urutan soal" class="min-h-11 rounded-2xl border border-soft-blue px-3" @change="emit('change')"><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="difficulty_asc">Termudah</option><option value="difficulty_desc">Tersulit</option></select>
    <select v-app-select v-model="pagination.limit" aria-label="Soal per halaman" class="min-h-11 rounded-2xl border border-soft-blue px-3" @change="emit('change')"><option v-for="n in [10,20,50]" :key="n" :value="n">{{n}} per halaman</option></select>
  </template>
  <button type="button" class="min-h-11 rounded-2xl border border-outline-variant px-3 text-sm font-bold text-primary-container disabled:opacity-50" :disabled="!Object.values(filters).some(Boolean)&&(!pagination||(pagination.limit===10&&pagination.sort==='newest'&&pagination.page===1))" @click="reset">Reset filter</button>
</template>
