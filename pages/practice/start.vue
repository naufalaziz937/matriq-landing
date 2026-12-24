<script setup>
import { activeCode, examCount, examMinutes, examSource, selectionYear, officialCount, lipReading } from '~/utils/curriculum'
import { lipGroup, lipGroups, lipTopic } from '~/utils/lip'
import { Microscope, ArrowLeft, ArrowRight, BookOpen, BookOpenText, Brain, Calculator, Globe2, Lightbulb, Play, Shapes } from 'lucide-vue-next';
import PageHero from '~/components/learning/PageHero.vue';
import { useStudentPage } from '~/composables/useStudentPage';
import { useUserPracticeStore } from '~/stores/api/userPractice';

const store = useUserPracticeStore();
const route = useRoute();
const aids=ref(true)
const mode=ref(['adaptive','mistakes','review'].includes(route.query.mode)?route.query.mode:'regular')
const topic=ref(String(route.query.topic||''))
const { ready, authorize } = useStudentPage('practice');
const { $appDialog } = useNuxtApp();
const count = ref(10);
const duration = ref(30);
const choosing = ref(false);
const configuring = computed(()=>Boolean(route.params.code));
const configuration = ref(null);
const checking = ref(false);
let availabilityRequest = 0;
const illustrations = {
  PU: [Brain, 'blue', 'Latih logika dan penarikan kesimpulan.'],
  PPU: [Lightbulb, 'yellow', 'Pahami makna kata dan hubungan gagasan.'],
  PBM: [BookOpenText, 'orange', 'Asah pemahaman bacaan dan penyuntingan.'],
  PK: [Calculator, 'blue', 'Pecahkan masalah bilangan dan operasi hitung.'],
  LIP: [BookOpen, 'orange', 'Tafsirkan bukti dan simpulkan isi bacaan.'],
  LBE: [Globe2, 'yellow', 'Pahami informasi dan ide dalam teks Inggris.'],
  PM: [Shapes, 'blue', 'Terapkan matematika dalam berbagai situasi.'],
};
const available = computed(() => Number(store.availability?.available_questions ?? 0));
const valid = computed(() => !checking.value && Number.isInteger(count.value) && count.value >= 1 && count.value <= Math.min(100, available.value)
  && Number.isInteger(duration.value) && duration.value >= 1 && duration.value <= 240);
const subject = computed(() => store.subtests.find(row => row.code === store.selectedSubtest));

const group = ref('')
const groups = [{code:'', name:'Semua Materi'}, ...lipGroups]
const topicsFor = code => store.categories.filter(c => !code || lipGroup(c.name) === code)
const visibleTopics = computed(() => topicsFor(group.value))
const totalFor = code => topicsFor(code).reduce((n,c) => n + Number(c.available_questions || 0), 0)
function chooseGroup(code) {
  group.value = code
  topic.value = ''
  store.selectedCategoryIds = visibleTopics.value.map(c => c.id)
}
async function choose(code) {
  if(!configuring.value)return navigateTo('/practice/configure/'+code);
  if (choosing.value) return;
  choosing.value = true;
  try {
    await store.fetchCategories(code);
    const linked=store.categories.find(c=>c.name===topic.value)
    if(linked)store.selectedCategoryIds=[linked.id]
    else if(code==='LIP')chooseGroup('')
    await nextTick();
    configuration.value?.focus();
  } finally {
    choosing.value = false;
  }
}
function toggle(key, value) {
  const values = store[key];
  store[key] = values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}
watch(() => [store.selectedSubtest, store.selectedCategoryIds.join(','), store.selectedLevels.join(',')], async () => {
  const id = ++availabilityRequest;
  checking.value = true;
  await store.fetchAvailability();
  if (id !== availabilityRequest) return;
  if (available.value && count.value > available.value) count.value = Math.min(10, available.value);
  checking.value = false;
});
async function begin() {
  if(mode.value!=='regular'){
    const params={subject:subject.value.code,topic:topic.value||group.value}
    return navigateTo(mode.value==='adaptive'?{path:'/practice/learn',query:{...params,mode:mode.value,count:count.value}}:{path:'/practice/notebook',query:{...params,filter:mode.value==='review'?'due':'active'}})
  }
  if (!valid.value || store.isStarting) return;
  const config = {
    subtest: store.selectedSubtest,
    category_ids: [...store.selectedCategoryIds],
    difficulty_levels: [...store.selectedLevels],
    question_count: count.value,
    duration_minutes: duration.value,aids:aids.value,
  };
  const names = store.categories.filter(category => config.category_ids.includes(category.id)).map(category => category.name);
  let sessionId;
  const started = await $appDialog.confirm({
    title: 'Siap mulai latihan?',
    message: `${subject.value.name} · ${config.question_count} soal · ${config.duration_minutes} menit\n${names.join(', ')}`,
    confirmText: 'Mulai Latihan',
  }, async () => {
    const data = await store.startSession(config);
    if (!data) throw new Error(store.error || 'Gagal memulai latihan.');
    sessionId = data.session_id;
  });
  if (started) await navigateTo(`/practice/session/${sessionId}`);
}
async function load() {
  const data = await store.fetchPracticeOverview();
  if (!data) return;
  const code = activeCode(String(route.params.code || route.query.subtest || ''));
  if(configuring.value&&!data.subtests.some(row=>row.code===code))return navigateTo('/practice/start',{replace:true});
  if (data.subtests.some(row => row.code === code)) await choose(code);
}
onMounted(async () => {
  if (!await authorize()) return;
  store.selectedSubtest = null;
  store.selectedCategoryIds = [];
  store.selectedLevels = [];
  store.availability = null;
  await load();
});
</script>

<template>
  <div class="learning-page space-y-4">
    <NuxtLink v-if="configuring" to="/practice/start" class="learning-action learning-action--quiet"><ArrowLeft class="size-4" /> Pilih subtes lain</NuxtLink>
    <PageHero v-else title="Pilih subtes latihan" :description="`UTBK ${selectionYear} terdiri dari ${examCount} soal dalam ${examMinutes} menit. Untuk latihan, kamu bisa mengatur jumlah soal dan durasi sendiri.`" mascot="thumbs">
      <template #actions><NuxtLink to="/practice" class="learning-action learning-action--quiet"><ArrowLeft class="size-4" /> Practice Analytics</NuxtLink></template>
    </PageHero>
    <a v-if="!configuring" :href="examSource" target="_blank" rel="noopener" class="inline-block font-bold text-blue-800 underline">Komponen UTBK menurut SNPMB</a>
    <p v-if="!ready || store.isLoading" class="learning-card motion-safe:animate-pulse" role="status"><MatriqLoader /></p>
    <div v-else-if="store.error && !store.subtests.length" class="learning-card space-y-2" role="alert">
      <p>{{ store.error }}</p><button class="learning-action learning-action--quiet" @click="load">Coba lagi</button>
    </div>
    <template v-else>
      <div v-if="!configuring" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Pilihan subtes">
        <button v-for="row in store.subtests" :key="row.code" type="button" :disabled="choosing"
          :aria-pressed="store.selectedSubtest === row.code" :class="{ 'ring-2 ring-blue-600': store.selectedSubtest === row.code }"
          class="learning-card flex min-h-36 flex-col items-start gap-2 text-left motion-safe:transition hover:border-blue-400 hover:bg-blue-50"
          @click="choose(row.code)">
          <span class="grid size-10 place-items-center rounded-xl" :class="`learning-tone-${illustrations[row.code]?.[1] || 'blue'}`">
            <component :is="illustrations[row.code]?.[0] || BookOpen" class="size-5" aria-hidden="true" />
          </span>
          <span class="text-sm font-extrabold">{{ row.code }} · {{ row.name }}</span>
          <span class="text-xs text-slate-600">{{ illustrations[row.code]?.[2] }}</span>
          <span class="mt-auto flex w-full items-center justify-between gap-2 text-xs font-bold text-blue-800">{{ row.available_questions }} soal aktif · {{officialCount[row.code]}} di UTBK <ArrowRight class="size-4" /></span>
        </button>
      </div>
      <section v-if="configuring && subject" ref="configuration" tabindex="-1" class="learning-card scroll-mt-20 space-y-4" aria-labelledby="practice-configuration">
        <h1 id="practice-configuration" class="flex items-center gap-3 text-xl font-extrabold"><component :is="illustrations[subject.code]?.[0] || BookOpen" class="size-9 shrink-0 rounded-xl bg-amber-300 p-1.5"/>{{ subject.name }} · {{subject.code}}</h1>
        <p v-if="subject.code==='LIP'" class="text-sm text-slate-700">{{lipReading}}</p>
        <fieldset v-if="subject.code==='LIP'" class="grid grid-cols-3 gap-2" :disabled="choosing">
          <legend class="mb-2 text-sm font-bold">Kelompok bacaan</legend>
          <button v-for="g in groups" :key="g.code" type="button" :aria-pressed="group===g.code"
            class="flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 p-2 text-sm font-bold"
            :class="group===g.code?'border-blue-950 bg-amber-300 text-blue-950 shadow-[2px_2px_0_#172554]':'border-blue-100 bg-white text-blue-900'"
            @click="chooseGroup(g.code)">
            <component :is="g.code==='SAINTEK'?Microscope:g.code==='SOSHUM'?Globe2:BookOpenText" class="size-5"/>
            {{g.name}}<span class="text-xs font-medium">{{totalFor(g.code)}} soal aktif</span>
          </button>
        </fieldset>
        <p v-if="store.error" role="alert" class="text-sm text-rose-700">{{ store.error }}</p>
        <form class="space-y-4" @submit.prevent="begin">
          <label class="block text-sm font-bold">Mode latihan
            <select v-app-select v-model="mode" class="mt-1 block w-full rounded-xl border border-blue-300 p-3">
              <option value="regular">Latihan Reguler</option><option value="adaptive">Latihan Adaptif</option>
              <option value="mistakes">Ulangi Kesalahan</option><option value="review">Review Terjadwal</option>
            </select>
          </label>
          <template v-if="mode!=='regular'">
            <label class="block font-bold">Materi<select v-app-select v-model="topic" class="mt-1 block w-full rounded-xl border border-blue-300 p-3"><option value="">Semua materi</option><option v-for="c in visibleTopics" :key="c.id">{{c.name}}</option></select></label>
            <template v-if="mode==='adaptive'">
              <p>{{topic?store.categories.find(c=>c.name===topic)?.available_questions||0:totalFor(group)}} soal aktif. Level mengikuti riwayatmu. Tanpa batas waktu.</p>
              <label class="block">Maksimal soal<input type="number" min="1" max="50" v-model.number="count" required class="ml-2 w-20 border rounded-xl p-2"></label>
            </template>
            <button class="learning-action" :disabled="choosing">{{mode==='adaptive'?'Mulai Latihan':'Pilih soal untuk diulang'}}</button>
          </template>
          <template v-else>
          <fieldset class="min-w-0"><legend class="mb-2 text-sm font-bold">Level latihan</legend>
            <div class="flex flex-wrap gap-2">
              <label v-for="level in store.levels" :key="level.level" class="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-blue-100 px-3 text-sm has-[:checked]:bg-blue-50">
                <input type="checkbox" :checked="store.selectedLevels.includes(level.level)" @change="toggle('selectedLevels', level.level)"> {{ level.name }}
              </label>
            </div>
          </fieldset>
          <fieldset class="min-w-0" :disabled="choosing"><legend class="mb-2 text-sm font-bold">Kategori soal</legend>
            <p v-if="choosing" role="status" class="text-sm text-slate-600"><MatriqLoader /></p>
            <p v-else-if="!visibleTopics.length" class="text-sm text-slate-600">Belum ada kategori yang tersedia.</p>
            <div v-else class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <label v-for="category in visibleTopics" :key="category.id" class="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 p-3 text-sm has-[:checked]:bg-blue-50">
                <input type="checkbox" :checked="store.selectedCategoryIds.includes(category.id)" @change="toggle('selectedCategoryIds', category.id)">
                <span class="min-w-0 flex-1 break-words">{{ group ? lipTopic(category.name) : category.name }}</span><span class="text-xs text-slate-600">{{ category.available_questions }}</span>
              </label>
            </div>
          </fieldset>
          <div class="grid gap-3 sm:max-w-md sm:grid-cols-2">
            <label class="min-w-0 text-sm font-semibold">Jumlah soal<input v-model.number="count" class="mt-1 w-full rounded-xl border border-blue-100 p-2" type="number" min="1" max="100" required></label>
            <label class="min-w-0 text-sm font-semibold">Durasi (menit)<input v-model.number="duration" class="mt-1 w-full rounded-xl border border-blue-100 p-2" type="number" min="1" max="240" required></label>
          </div>
          <p aria-live="polite" class="text-sm text-slate-600"><MatriqLoader v-if="checking" size="small" label="Memeriksa ketersediaan" /><template v-else>{{available}} soal tersedia sesuai pilihan.</template></p>
          <label class="grid gap-2 font-bold">Alat belajar<select v-app-select v-model="aids" class="rounded-xl border p-3"><option :value="true">Dengan alat bantu</option><option :value="false">Tanpa alat bantu</option></select></label>
          <p class="text-sm">Coretan dan kalkulator membantu latihan. Fasilitas ujian resmi bisa berbeda.</p>
          <button type="submit" class="learning-action" :disabled="!valid || choosing || store.isStarting"><Play class="size-4" /> Tinjau Ringkasan</button>
          </template>
        </form>
      </section>
    </template>
  </div>
</template>
