<script setup>
import { ref, onMounted } from 'vue';
import { ChartNoAxesCombined, RefreshCw, Users } from 'lucide-vue-next';
import LineChart from '~/components/analytics/LineChart.vue';
import { useAdminAnalyticsStore } from '~/stores/api/adminAnalytics';

const analytics = useAdminAnalyticsStore();
const widgets = ref({});
const loading = ref(false);
const labels = { 1: 'Admin', 2: 'Siswa', 3: 'Tutor' };
async function load() {
  loading.value = true;
  const keys = ['userGrowth', 'roleDistribution', 'overview', 'recentActivity'];
  const result = await Promise.allSettled(keys.map(key => analytics.fetchEndpoint(key, { period: '30d' })));
  widgets.value = Object.fromEntries(result.map((item, index) => [keys[index], item.status === 'fulfilled' ? item.value : null]));
  loading.value = false;
}
onMounted(load);
</script>

<template>
  <section aria-labelledby="admin-activity-title" class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 id="admin-activity-title" class="font-extrabold text-blue-900">Aktivitas platform</h2>
      <button type="button" class="learning-action learning-action--quiet" :disabled="loading" @click="load"><RefreshCw class="size-4" /> Muat ulang</button>
    </div>
    <p v-if="loading" class="learning-card motion-safe:animate-pulse" role="status">Memuat aktivitas…</p>
    <div v-else class="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <article class="learning-card">
        <h3 class="flex items-center gap-2 font-bold"><ChartNoAxesCombined class="size-5 text-blue-700" /> Pengguna baru · 30 hari</h3>
        <LineChart v-if="widgets.userGrowth?.some(row => row.total > 0)" class="mt-3" :rows="widgets.userGrowth" :series="[{ key: 'total', label: 'Pengguna baru' }]" area />
        <p v-else class="mt-3 text-sm text-slate-600">{{ widgets.userGrowth ? 'Belum ada pengguna baru pada periode ini.' : 'Pertumbuhan pengguna gagal dimuat.' }}</p>
      </article>
      <article class="learning-card space-y-3">
        <h3 class="flex items-center gap-2 font-bold"><Users class="size-5 text-blue-700" /> Siswa dan Tutor</h3>
        <dl v-if="widgets.roleDistribution" class="flex flex-wrap gap-2">
          <div v-for="entry in widgets.roleDistribution" :key="entry.role" :class="['learning-chip', entry.role === 1 ? 'learning-tone-blue' : entry.role === 2 ? 'learning-tone-yellow' : 'learning-tone-orange']"><dt>{{ labels[entry.role] || 'Role ' + entry.role }}</dt><dd class="ml-2">{{ entry.total }}</dd></div>
        </dl>
        <p v-else class="text-sm text-slate-600">Distribusi role gagal dimuat.</p>
        <dl v-if="widgets.overview" class="grid grid-cols-2 gap-2 text-sm">
          <div class="learning-tone-yellow rounded-xl p-2"><dt>Rekap tryout</dt><dd class="font-bold">{{ widgets.overview.total_tryout_recaps }}</dd></div>
          <div v-if="widgets.overview.total_practice_sessions != null" class="learning-tone-orange rounded-xl p-2"><dt>Latihan selesai</dt><dd class="font-bold">{{ widgets.overview.total_practice_sessions }}</dd></div>
        </dl>
        <h3 class="border-t border-blue-100 pt-3 font-bold">Rekap terbaru</h3>
        <ul v-if="widgets.recentActivity?.length" class="divide-y divide-blue-100">
          <li v-for="(item, index) in widgets.recentActivity.slice(0, 3)" :key="index" class="break-words py-2 text-sm"><strong>{{ item.nama }}</strong> · {{ item.category }}</li>
        </ul>
        <p v-else class="text-sm text-slate-600">{{ widgets.recentActivity ? 'Belum ada rekap baru.' : 'Aktivitas terbaru gagal dimuat.' }}</p>
      </article>
    </div>
  </section>
</template>
