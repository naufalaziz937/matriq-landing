<script setup>
import LearningFocus from '~/components/learning/LearningFocus.vue'
import { ArrowRight, Check, Circle, Flag, Lock, Play, Target } from 'lucide-vue-next';
import PageHero from '~/components/learning/PageHero.vue';
import { useStudentPage } from '~/composables/useStudentPage';
import { useUserRoadmapStore } from '~/stores/api/userRoadmap';

const store = useUserRoadmapStore();
const { ready, authorize } = useStudentPage('roadmap.self');
const selectedStage = ref(null);
const completed = computed(() => store.stages.filter(stage => stage.status === 'completed').length);
const next = computed(() => store.milestones[0]);
const links = { 1: '/profile', 2: '/practice/start', 3: '/practice/start', 4: '/tryout-recap', 5: '/practice' };
const actions = { 1: 'Lengkapi profil dan target', 2: 'Latih kategori soal', 3: 'Mulai latihan', 4: 'Buka rekap tryout', 5: 'Tinjau latihan' };
const state = {
  completed: { label: 'Selesai', icon: Check, tone: 'blue' },
  active: { label: 'Tahap saat ini', icon: Play, tone: 'yellow' },
  available: { label: 'Terbuka', icon: Circle, tone: 'blue' },
  locked: { label: 'Terkunci', icon: Lock, tone: 'neutral' },
};
const examDate = computed(() => store.countdown?.exam_date
  ? new Date(store.countdown.exam_date + 'T00:00:00+07:00').toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }) : '');
function selectStage(id) { selectedStage.value = selectedStage.value === id ? null : id; }
async function load() {
  await store.fetchRoadmap();
  selectedStage.value = store.currentStage;
}
onMounted(async () => { if (await authorize()) await load(); });
</script>

<template>
  <div class="learning-page space-y-4">
    <PageHero title="Roadmap Belajar" description="Satu tahap demi satu tahap menuju SNBT." mascot="slide" />

    <p v-if="!ready || store.isLoading" class="learning-card motion-safe:animate-pulse" role="status"><MatriqLoader /></p>
    <div v-else-if="store.error" class="learning-card space-y-2" role="alert">
      <p>{{ store.error }}</p><button class="learning-action learning-action--quiet" @click="load">Coba lagi</button>
    </div>
    <template v-else-if="store.roadmap">
      <LearningFocus context="roadmap" />
      <section class="learning-card">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div><h2 class="font-extrabold">Kesiapan SNBT {{ store.roadmap.snbt_year }}</h2><p class="text-sm text-slate-600">{{ completed }} dari {{ store.stages.length }} tahap selesai</p></div>
          <strong class="text-2xl text-blue-800">{{ store.readiness.percentage }}%</strong>
        </div>
        <progress class="learning-progress mt-3" aria-label="Kesiapan SNBT" :value="store.readiness.percentage" max="100" />
      </section>

      <div class="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section id="stages" class="learning-card">
          <h2 class="mb-4 font-extrabold">Tahapan perjalanan</h2>
          <ol class="learning-timeline">
            <li v-for="stage in store.stages" :key="stage.id" class="relative grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-2.5 pb-3 last:pb-0 sm:gap-3" :aria-current="stage.status === 'active' ? 'step' : undefined">
              <span class="relative grid size-9 place-items-center rounded-full border-2 border-white" :class="'learning-tone-' + (state[stage.status]?.tone || 'neutral')">
                <component :is="state[stage.status]?.icon || Circle" class="size-4" aria-hidden="true" />
              </span>
              <div class="min-w-0 rounded-xl border p-3" :class="stage.status === 'active' ? 'border-amber-200 bg-amber-50' : 'border-blue-100'">
                <button type="button" class="flex w-full items-start justify-between gap-2 text-left" :aria-expanded="selectedStage === stage.id" :aria-controls="'stage-' + stage.id" @click="selectStage(stage.id)">
                  <span class="min-w-0"><strong class="block text-sm">{{ stage.title }}</strong><span class="mt-1 block text-xs text-slate-600">{{ state[stage.status]?.label }} · {{ stage.detail }}</span></span>
                  <span class="shrink-0 text-sm font-bold">{{ stage.progress }}%</span>
                </button>
                <div v-show="selectedStage === stage.id" :id="'stage-' + stage.id" class="mt-3 space-y-2 text-sm text-slate-700">
                  <p>{{ stage.description }}</p>
                  <progress class="learning-progress" :value="stage.progress" max="100" :aria-label="stage.title" />
                  <NuxtLink v-if="stage.status === 'active' || stage.status === 'available'" :to="links[stage.id]" class="learning-action mt-1">{{ actions[stage.id] }} <ArrowRight class="size-4" /></NuxtLink>
                </div>
              </div>
            </li>
          </ol>
        </section>

        <aside class="space-y-4">
          <section class="learning-card">
            <h2 class="flex items-center gap-2 font-extrabold"><Flag class="size-5 text-orange-700" /> Target berikutnya</h2>
            <p class="mt-2 text-sm">{{ next?.title || 'Semua target yang tersedia sudah tercapai.' }}</p>
            <a v-if="next?.path?.startsWith('#')" :href="next.path" class="mt-2 inline-block text-sm font-bold text-blue-800 underline">Lihat progres</a>
            <NuxtLink v-else-if="next?.path" :to="next.path" class="mt-2 inline-block text-sm font-bold text-blue-800 underline">Buka target</NuxtLink>
            <p v-if="examDate" class="mt-3 text-xs text-slate-600">Jadwal SNBT · {{ examDate }}</p>
          </section>
          <section class="learning-card learning-tone-blue flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <h2 class="font-extrabold">{{ store.recommendation?.title || 'Rencana belajar' }}</h2>
              <p class="mt-1 text-sm">{{ store.recommendation?.description }}</p>
              <NuxtLink v-if="store.recommendation?.subtest_code" to="/study-plan?source=roadmap" class="learning-action learning-action--quiet mt-3">Jadwalkan latihan</NuxtLink>
            </div>
            <img src="/mascot/duduk-nobg.svg" width="64" height="64" alt="" class="hidden size-16 shrink-0 object-contain sm:block" />
          </section>
          <section id="tryout" class="learning-card space-y-2 text-sm">
            <h2 class="flex items-center gap-2 font-extrabold"><Target class="size-5 text-blue-700" /> Target kampus</h2>
            <p>{{ [store.target?.campus, store.target?.program].filter(Boolean).join(' · ') || 'Belum ada target kampus.' }}</p>
            <p v-if="store.target?.target_score != null">Target skor <strong>{{ store.target.target_score }}</strong></p>
            <p v-if="store.tryout?.latest_score != null">Skor terakhir <strong>{{ store.tryout.latest_score }}</strong> · {{ store.tryout.total_recap }} rekap</p>
            <NuxtLink to="/profile" class="inline-block font-bold text-blue-800 underline">Atur target</NuxtLink>
          </section>
        </aside>
      </div>

      <details id="subtests" class="learning-card">
        <summary class="cursor-pointer font-extrabold">Rincian progres subtes</summary>
        <p class="mt-2 text-sm text-slate-600">{{ store.tip?.content }}</p>
        <ul class="mt-3 grid gap-3 sm:grid-cols-2">
          <li v-for="item in store.subtests" :key="item.code" class="min-w-0 space-y-1 border-t border-blue-100 pt-2 text-sm">
            <strong>{{ item.code }} · {{ item.name }}</strong>
            <p>{{ item.topics_completed }} / {{ item.topics_total }} kategori · {{ item.questions_attempted }} soal</p>
            <p class="text-xs text-slate-600">Akurasi {{ item.accuracy == null ? '—' : item.accuracy + '%' }} · {{ item.recommended_action }}</p>
            <p v-if="store.performance.find(row => row.code === item.code)?.source === 'tryout_score'" class="text-xs text-slate-600">Skor tryout {{ store.performance.find(row => row.code === item.code).value }}</p>
          </li>
        </ul>
      </details>
      <details v-if="store.milestones.length > 1" class="learning-card">
        <summary class="cursor-pointer font-extrabold">Milestone lainnya</summary>
        <ul class="mt-2 divide-y divide-blue-100 text-sm">
          <li v-for="item in store.milestones.slice(1)" :key="item.type" class="py-2">
            <a v-if="item.path?.startsWith('#')" :href="item.path" class="font-semibold text-blue-800 underline">{{ item.title }}</a>
            <NuxtLink v-else-if="item.path" :to="item.path" class="font-semibold text-blue-800 underline">{{ item.title }}</NuxtLink>
            <span v-else>{{ item.title }}</span>
          </li>
        </ul>
      </details>
    </template>
  </div>
</template>

<style scoped>
.learning-timeline { position: relative; }
.learning-timeline::before { content: ''; position: absolute; inset-block: 1rem 1.5rem; inset-inline-start: 1.08rem; width: 2px; background: var(--learn-border); }
</style>
