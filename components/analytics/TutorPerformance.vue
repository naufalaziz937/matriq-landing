<script setup>
import LearningReport from '~/components/learning/LearningReport.vue'
import { computed, ref, watch } from 'vue'
import LineChart from '~/components/analytics/LineChart.vue'
import { useTutorInsightsStore } from '~/stores/api/tutorInsights'

const props = defineProps({ section: { type: String, required: true } })
const store = useTutorInsightsStore()
const insights = computed(() => props.section === 'student-insights')
const data = computed(() => insights.value ? store.studentInsights : store.analytics)
const period = ref('all')
watch(period, value => store.fetchSection(props.section, value))
const percent = n => n == null ? '—' : n.toLocaleString('id-ID') + '%'
const days = computed(() => (data.value?.trend || []).map(row => ({ ...row, day: row.label })))
const groups = computed(() => [
  ['Subtes', data.value?.hardest_subtests],
  ['Tingkat kesulitan', data.value?.difficulty],
  ['Kategori', data.value?.hardest_categories],
  ['Materi', data.value?.hardest_materials],
])
const cards = computed(() => {
  const v = data.value
  return v ? [['Siswa', v.student_count], ['Jawaban', v.total_attempts], ['Akurasi', percent(v.average_accuracy)],
    ['Benar', v.correct_count], ['Salah', v.wrong_count], ['Hari aktif', v.active_days]] : []
})
</script>

<template>
  <section class="mt-5 min-w-0 space-y-4">
    <LearningReport v-if="!insights"/>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-title-md text-title-md">Hasil latihan dan tryout siswa</h2>
      <select v-app-select v-model="period" aria-label="Periode latihan dan tryout" class="rounded-xl border border-soft-blue bg-white p-2 text-sm">
        <option value="all">Semua waktu</option>
        <option v-for="n in [7,30,90]" :key="n" :value="n+'d'">{{ n }} hari terakhir</option>
        <option value="1y">365 hari terakhir</option>
      </select>
    </div>
    <div v-if="store.loading" class="h-48 animate-pulse rounded-3xl bg-surface-container" />
    <p v-else-if="!data?.available" class="rounded-2xl bg-pale-blue p-5 text-sm text-primary-container">
      {{ data?.notice || 'Belum ada jawaban pada soal Anda untuk periode ini.' }}
    </p>
    <template v-else>
      <p class="text-sm text-on-surface-variant">Akurasi dihitung dari jawaban yang terisi pada soal Anda dalam sesi yang sudah selesai.</p>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <article v-for="[label,value] in cards" :key="label" class="rounded-2xl border border-soft-blue bg-white p-4 shadow-sm">
          <p class="text-xs text-slate-600">{{ label }}</p>
          <strong class="mt-1 block text-xl text-blue-700">{{ value }}</strong>
        </article>
      </div>
      <article class="min-w-0 rounded-3xl border border-soft-blue bg-white p-4 shadow-sm sm:p-6">
        <h3 class="font-bold">Akurasi harian</h3>
        <p class="mt-1 text-sm text-slate-600">{{ data.session_count }} sesi dalam {{ data.active_days }} hari aktif (WIB)</p>
        <LineChart :rows="days" :maximum="100" :series="[{ key: 'accuracy', label: 'Akurasi (%)' }]" />
        <p v-if="data.change_points != null" class="text-sm font-medium">
          {{ data.change_points === 0 ? 'Akurasi sama' : (data.change_points > 0 ? 'Naik ' : 'Turun ') + Math.abs(data.change_points).toLocaleString('id-ID') + ' poin persentase' }} dari hari aktif pertama ke terakhir.
        </p>
        <p v-else class="text-sm text-slate-600">Perubahan akurasi terlihat setelah dua hari aktif.</p>
        <p v-if="insights && data.strongest_subtest?.accuracy > data.weakest_subtest?.accuracy" class="mt-2 text-sm">
          Akurasi tertinggi di {{ data.strongest_subtest.label }} dan terendah di {{ data.weakest_subtest.label }}.
        </p>
      </article>
      <div class="grid min-w-0 gap-4 xl:grid-cols-2">
        <article v-for="[title,rows] in groups" :key="title" class="min-w-0 rounded-3xl border border-soft-blue bg-white p-4 shadow-sm sm:p-6">
          <h3 class="font-bold">{{ title }}</h3>
          <p v-if="!rows?.length" class="mt-3 text-sm text-slate-600">Belum ada soal yang terhubung dengan materi.</p>
          <ul v-else class="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto">
            <li v-for="row in rows" :key="row.label" class="py-3 text-sm">
              <div class="flex items-start justify-between gap-3">
                <span class="min-w-0 break-words">{{ title === 'Tingkat kesulitan' ? 'Level ' : '' }}{{ row.label }}</span>
                <strong class="text-blue-700">{{ percent(row.accuracy) }}</strong>
              </div>
              <div class="my-2 h-2 overflow-hidden rounded-full bg-amber-200"><div class="h-full bg-blue-600" :style="{ width: row.accuracy+'%' }" /></div>
              <span class="text-xs text-slate-600">{{ row.correct }} benar · {{ row.wrong }} salah</span>
            </li>
          </ul>
        </article>
      </div>
    </template>
  </section>
</template>
