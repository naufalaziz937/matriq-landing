<script setup>
import { ArrowRight, BookOpen, Check, Clock3, Flame, Play, Target, Trophy, X } from 'lucide-vue-next';
import PageHero from '~/components/learning/PageHero.vue';
import NotebookLink from '~/components/learning/NotebookLink.vue';
import StatGrid from '~/components/learning/StatGrid.vue';
import LineChart from '~/components/analytics/LineChart.vue';
import { useStudentPage } from '~/composables/useStudentPage';
import { useUserPracticeStore } from '~/stores/api/userPractice';

const store = useUserPracticeStore();
const route = useRoute();
const { ready, authorize } = useStudentPage('practice');
const range = ref('30d');
const data = ref(null);
const error = ref('');
const loading = ref(true);
const page = ref(1);
const trendKey = ref('accuracy');
let requestId = 0;
const periods = [['7d', '7 hari'], ['30d', '30 hari'], ['all', 'Semua waktu']];
const trends = { accuracy: 'Akurasi (%)', average_score: 'Skor (%)', answered: 'Soal dijawab' };
const number = value => value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const percent = value => number(value) === '—' ? '—' : number(value) + '%';
const date = value => new Date(value).toLocaleDateString('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
const metrics = computed(() => {
  const s = data.value?.summary;
  if (!s) return [];
  return [
    { label: 'Soal dijawab', value: number(s.answered), icon: BookOpen },
    { label: 'Akurasi jawaban', value: percent(s.accuracy), icon: Target },
    { label: 'Jawaban benar', value: number(s.correct), icon: Check },
    { label: 'Jawaban salah', value: number(s.wrong), icon: X },
    { label: 'Sesi selesai', value: number(s.sessions), icon: Play },
    { label: 'Rata-rata skor sesi', value: percent(s.average_score), icon: Trophy },
    { label: 'Waktu latihan', value: s.duration_seconds < 60 ? number(s.duration_seconds) + ' detik' : number(Math.round(s.duration_seconds / 60)) + ' menit', icon: Clock3 },
    { label: 'Streak latihan', value: number(s.streak_days) + ' hari', icon: Flame },
  ];
});
const ranked = computed(() => [...(data.value?.subtests || [])]
  .filter(subject => subject.answered > 0 && subject.accuracy != null)
  .sort((a, b) => b.accuracy - a.accuracy || b.answered - a.answered));
const reliable = computed(() => ranked.value.filter(subject => subject.answered >= 10));
const best = computed(() => reliable.value[0]);
const focus = computed(() => {
  const lowest = reliable.value.at(-1);
  return lowest && lowest.accuracy < 100 && (reliable.value.length === 1 || lowest.accuracy < best.value.accuracy) ? lowest : null;
});
const visibleHistory = computed(() => data.value?.history.slice((page.value - 1) * 8, page.value * 8) || []);
const pages = computed(() => Math.max(1, Math.ceil((data.value?.history.length || 0) / 8)));
const chartRows = computed(() => (data.value?.trend || []).filter(row => row[trendKey.value] != null));

async function load() {
  const id = ++requestId;
  loading.value = true;
  error.value = '';
  try {
    const { data: result } = await store.request('/analytics', { query: { range: range.value } });
    if (id === requestId) data.value = result;
  } catch (err) {
    if (id === requestId) error.value = err?.data?.message || 'Statistik latihan gagal dimuat.';
  } finally {
    if (id === requestId) loading.value = false;
  }
}
if(!route.query.subtest)useBoundFilters({
  period:[listChoice(periods.map(([k])=>k),'30d'),range],
  type:[listChoice(Object.keys(trends),'accuracy'),trendKey],
  page:[listNumber(),page]
},(key,old)=>{if(key==='period'||(key==='route'&&old.period!==range.value))load()})
onMounted(async () => {
  if (!await authorize()) return;
  if (route.query.subtest) return navigateTo('/practice/configure/'+encodeURIComponent(String(route.query.subtest)), { replace: true });
  await load();
});
</script>

<template>
  <div class="learning-page space-y-4">
    <PageHero title="Practice Analytics" description="Lihat perkembanganmu dari setiap sesi dan temukan latihan berikutnya." mascot="tingkat">
      <template #right><NotebookLink source="practice"/><NuxtLink class="learning-action" to="/play?mode=practice">Main bersama</NuxtLink><NuxtLink to="/practice/start" class="learning-action"><Play class="size-4" /> Mulai Latihan</NuxtLink></template>
    </PageHero>

    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-extrabold">Ringkasan latihan</h2>
      <label class="flex flex-wrap items-center gap-2 text-sm font-semibold">
        Periode
        <select v-app-select v-model="range" :disabled="!ready" class="min-h-11 rounded-xl border border-blue-100 bg-white px-3">
          <option v-for="[value, label] in periods" :key="value" :value="value">{{ label }}</option>
        </select>
      </label>
    </div>
    <div v-if="!ready || loading" role="status" class="learning-card motion-safe:animate-pulse"><MatriqLoader /></div>
    <div v-else-if="error" role="alert" class="learning-card flex flex-wrap items-center justify-between gap-3"><p>{{ error }}</p><button class="learning-action learning-action--quiet" @click="load">Coba lagi</button></div>
    <section v-else-if="!data?.summary.sessions" class="learning-card py-8 text-center">
      <img src="/mascot/duduk-nobg.svg" width="112" height="112" alt="" class="mx-auto mb-3 size-24 object-contain">
      <h3 class="text-lg font-bold">{{ range === 'all' ? 'Latihan pertamamu menanti' : 'Belum ada latihan pada periode ini' }}</h3>
      <p class="mx-auto mt-2 max-w-sm text-sm text-slate-600">Mulai dari subtes pilihanmu dan lihat progres setelah sesi pertama.</p>
      <NuxtLink to="/practice/start" class="learning-action mt-4">Mulai Latihan</NuxtLink>
    </section>
    <template v-else>
      <StatGrid :items="metrics" />
      <div class="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section class="learning-card space-y-3">
          <h2 class="font-extrabold">Perkembangan latihan</h2>
          <div class="flex flex-wrap gap-1.5" role="group" aria-label="Metrik grafik">
            <button v-for="(label, key) in trends" :key="key" :aria-pressed="key === trendKey" class="learning-action" :class="{ 'learning-action--quiet': key !== trendKey }" @click="trendKey = key">{{ label }}</button>
          </div>
          <p class="text-xs text-slate-600">{{ range === 'all' ? 'Dikelompokkan per bulan' : 'Dikelompokkan per hari latihan' }}</p>
          <LineChart :rows="chartRows" :series="[{ key: trendKey, label: trends[trendKey] }]" :maximum="trendKey === 'answered' ? undefined : 100" area />
        </section>
        <section class="learning-card space-y-3">
          <h2 class="font-extrabold">Distribusi jawaban</h2>
          <div v-if="data.summary.answered" class="flex h-3 overflow-hidden rounded-full bg-orange-300" aria-hidden="true"><div class="bg-blue-600" :style="{ width: data.summary.accuracy + '%' }" /></div>
          <p v-else class="text-sm text-slate-600">Belum ada jawaban tersimpan.</p>
          <div class="flex flex-wrap gap-2"><span class="learning-chip">{{ number(data.summary.correct) }} benar</span><span class="learning-chip learning-tone-orange">{{ number(data.summary.wrong) }} salah</span></div>
          <p v-if="best" class="border-t border-blue-100 pt-3 text-sm"><strong>Performa terbaik</strong><br>{{ best.name }} · {{ percent(best.accuracy) }}</p>
          <div v-if="focus" class="learning-tone-yellow space-y-2 rounded-xl p-3 text-sm">
            <p><strong>Subtes untuk ditingkatkan</strong><br>Yuk, latihan {{ focus.name }} lagi. Kamu menjawab {{ number(focus.answered) }} soal dengan akurasi {{ percent(focus.accuracy) }}.</p>
            <NuxtLink :to="{ path: '/practice/start', query: { subtest: focus.code } }" class="inline-flex min-h-11 items-center gap-1 font-bold underline">Latihan {{ focus.code }} <ArrowRight class="size-4" /></NuxtLink>
          </div>
          <p v-if="!best" class="text-sm text-slate-600">Jawab minimal 10 soal pada satu subtes untuk mendapat analisis yang lebih representatif.</p>
        </section>
      </div>
      <section class="learning-card">
        <h2 class="font-extrabold">Performa per subtes</h2>
        <ul class="mt-3 grid gap-x-5 gap-y-3 md:grid-cols-2">
          <li v-for="subject in data.subtests" :key="subject.code" class="min-w-0">
            <div class="mb-1 flex justify-between gap-2 text-sm"><strong>{{ subject.code }} · {{ subject.name }}</strong><span class="shrink-0">{{ percent(subject.accuracy) }}</span></div>
            <progress class="learning-progress" :aria-label="'Akurasi ' + subject.name" :value="subject.accuracy ?? 0" max="100" />
            <p class="mt-1 text-xs text-slate-600">{{ number(subject.answered) }} soal dijawab</p>
          </li>
        </ul>
      </section>
      <section class="learning-card">
        <h2 class="font-extrabold">Aktivitas dan riwayat latihan</h2>
        <ul class="mt-2 divide-y divide-blue-100">
          <li v-for="session in visibleHistory" :key="session.session_id" class="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <div><strong>{{ session.subtest }} · {{ percent(session.accuracy) }}</strong><p class="text-xs text-slate-600">{{ date(session.completed_at) }} · {{ session.correct_count }} benar dari {{ session.question_count }} soal</p></div>
            <NuxtLink :to="{ path: `/practice/session/${session.session_id}`, query: { view: 'review' } }" class="learning-action learning-action--quiet">Review soal <ArrowRight class="size-4" /></NuxtLink>
          </li>
        </ul>
        <nav v-if="pages > 1" class="mt-3 flex flex-wrap items-center gap-2 text-sm" aria-label="Halaman riwayat latihan">
          <button class="learning-action learning-action--quiet" :disabled="page === 1" @click="page--">Sebelumnya</button>
          <span aria-live="polite">{{ page }} / {{ pages }}</span>
          <button class="learning-action learning-action--quiet" :disabled="page === pages" @click="page++">Berikutnya</button>
        </nav>
      </section>
    </template>
  </div>
</template>
