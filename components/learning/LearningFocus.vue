<script setup>
import MatriqLoader from '~/components/MatriqLoader.vue'
import { subjectCodes } from '~/utils/curriculum'
import { useLearning, learningModes } from "~/composables/useLearning";
import {useUserTryoutRecapStore} from '~/stores/api/userTryoutRecap'
const recap=useUserTryoutRecapStore()
import { useSupportSettingsStore } from "~/stores/api/supportSettings";
import { RefreshCw } from "lucide-vue-next";
const props = defineProps({ context: String, target: Number });
defineEmits(["suggest"]);
const settings = useSupportSettingsStore();
const { ask, error, busy } = useLearning();
const data = ref(),
  minutes = ref(30),
  limit = ref(6);
const topics = computed(() => data.value?.topics || []);
const focus = computed(() =>
  topics.value.find((t) => t.mastery !== "Dikuasai"),
);
const total = (k) => topics.value.reduce((s, t) => s + t[k], 0);
const days = computed(() =>
  Math.ceil(
    (Date.parse(settings.general.snbt_exam_date) - Date.now()) / 86400000,
  ),
);
const count = computed(() =>
  Math.min(
    50,
    Math.max(1, Math.floor((minutes.value * 60) / (focus.value?.pace || 120))),
    props.target || data.value?.plan?.target || data.value?.daily || 10,
    focus.value?.due || Infinity,
  ),
);
const label = computed(
  () =>
    (focus.value?.due ? "Review " : "Latihan ") +
    count.value +
    " soal " +
    (focus.value?.topic || "campuran"),
);
const unseen = computed(() =>
  subjectCodes.filter(
    (s) => !topics.value.some((t) => t.subject === s),
  ),
);
const link = (t, path, extra = {}) => ({
  path,
  query: { subject: t?.subject, topic: t?.topic, ...extra },
});
const date = (d) =>
  new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const load = async () => {
  const d = await ask("summary");
  if (d) data.value = d;
};
onMounted(()=>{
  load()
  if(!recap.isLoading&&!recap.summary) recap.fetchOverview()
})
</script>
<template>
  <section
    class="learning-card focus-panel space-y-3" :class="'focus-'+context" :aria-busy="busy"
    aria-label="Rekomendasi belajar"
  >
    <header>
      <h2>
        {{
          context === "roadmap"
            ? "Penguasaan materi"
            : context === "plan"
              ? "Saran untuk jadwalmu"
              : "Fokus hari ini"
        }}
      </h2>
      <button :disabled="busy" @click="load">
        <RefreshCw :size="16" />{{
          data?.more ? "Muat riwayat berikutnya" : "Perbarui"
        }}
      </button>
    </header>
    <div v-if="!data&&!error" class="flex min-h-32 items-center justify-center rounded-xl bg-blue-50"><MatriqLoader/></div>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="data&&!error">
      <p v-if="data.more">
        Masih ada riwayat yang belum dihitung. Muat sesi berikutnya untuk
        melengkapi rekomendasi.
      </p>
      <nav v-for="r in data.open" :key="r.id">
        <NuxtLink :to="'/practice/learn?id=' + r.id"
          >Lanjutkan {{ learningModes[r.mode] }} · {{ r.done }}/{{
            r.total
          }}</NuxtLink
        >
      </nav>
      <p v-if="focus">
        <strong>{{ focus.subject }} · {{ focus.topic }}</strong> —
        {{
          focus.samples < 5
            ? "Belum cukup data untuk menilai penguasaan"
            : focus.mastery
        }}. Akurasi {{ focus.accuracy }}% dari {{ focus.attempted }} jawaban.
      </p>
      <p v-else-if="!topics.length">
        Mulai dari latihan campuran. Hasilmu akan menentukan materi berikutnya.
      </p>
      <p v-else>
        Semua materi yang sudah dicoba mencapai target. Coba variasi soal lain.
      </p>
      <nav v-if="topics.length">
        <NuxtLink to="/practice/notebook?filter=due"
          >Review hingga hari ini · {{ total("due") }}</NuxtLink
        >
        <NuxtLink to="/practice/notebook?filter=late"
          >Terlambat · {{ total("late") }}</NuxtLink
        >
        <NuxtLink to="/practice/notebook"
          >{{ total("active") }} soal belum dikuasai</NuxtLink
        >
      </nav>
      <template v-if="context === 'plan'">
        <label
          >Waktu belajar
          <input
            type="number"
            v-model.number="minutes"
            min="5"
            max="240"
            class="w-20 rounded-lg border p-2"
          />
          menit</label
        >
        <p v-if="focus?.pace">
          Perkiraan {{ focus.pace }} detik per soal berdasarkan riwayat materi
          ini. Kecepatan hanya memengaruhi jumlah soal.
        </p>
        <p v-if="days >= 0">
          {{ days }} hari menuju UTBK.
          {{
            days <= 7
              ? "Dahulukan review dan evaluasi singkat."
              : "Sisihkan waktu tiap pekan untuk mengecek progres."
          }}
        </p>
        <nav>
          <button
            :disabled="
              !Number.isInteger(minutes) || minutes < 5 || minutes > 240
            "
            @click="
              $emit('suggest', {
                title: label,
                type: focus?.due ? 'review' : 'practice',
                duration_minutes: minutes,
                subtest: focus?.subject || '',
                target_questions: count,
              })
            "
          >
            Jadwalkan · {{ label }}
          </button>
          <button
            v-if="focus"
            @click="
              $emit('suggest', {
                title: 'Quiz Kilat ' + focus.topic,
                type: 'practice',
                duration_minutes: 10,
                subtest: focus.subject,
              })
            "
          >
            Jadwalkan Quiz Kilat
          </button>
          <button
            @click="
              $emit('suggest', {
                title: 'Evaluasi mingguan',
                type: 'review',
                duration_minutes: 15,
              })
            "
          >
            Jadwalkan evaluasi
          </button>
        </nav>
      </template>
      <nav v-else>
        <NuxtLink
          v-if="total('due')"
          class="learning-action"
          to="/practice/learn?mode=review"
          >Mulai review</NuxtLink
        >
        <NuxtLink
          :class="{ 'learning-action': !total('due') }"
          :to="link(null, '/practice/learn', { mode: 'adaptive', count })"
          >Latihan Adaptif · hingga {{ count }} soal</NuxtLink
        >
        <NuxtLink v-if="focus" :to="link(focus, '/quiz')">Quiz Kilat</NuxtLink>
      </nav>
      <NuxtLink to="/tryout-recap/planning">Pilihan jurusan <span v-if="recap.target?.program">· {{recap.target.program}}</span><span v-if="recap.target?.target_score">· Target {{recap.target.target_score}}</span></NuxtLink>
      <NuxtLink v-if="data.plan" to="/study-plan"
        >Jadwal {{ date(data.plan.start) }} · {{ data.plan.title }}</NuxtLink
      >
      <template v-if="context === 'dashboard'">
        <nav
          v-if="data.live && !data.open.some((r) => r.mode === 'diagnostic')"
        >
          <NuxtLink to="/practice/learn?mode=diagnostic"
            >Tes diagnostik singkat · {{ 7 * data.short }} soal</NuxtLink
          >
          <NuxtLink
            v-if="data.full > data.short"
            to="/practice/learn?mode=diagnostic&full=1"
            >Tes lengkap · {{ 7 * data.full }} soal</NuxtLink
          >
        </nav>
        <p v-else-if="!data.live">
          Tes diagnostik tujuh subtes belum diterbitkan.
        </p>
        <NuxtLink v-if="data.last" :to="'/practice/learn?id=' + data.last"
          >Hasil diagnostik terakhir</NuxtLink
        >
      </template>
      <template v-if="context === 'roadmap'">
        <p v-if="unseen.length">Belum dipelajari · {{ unseen.join(", ") }}</p>
        <article
          v-for="t in topics.slice(0, limit)"
          :key="t.subject + t.topic"
          class="border-t pt-3"
        >
          <strong>{{ t.subject }} · {{ t.topic }}</strong> · {{ t.mastery }}
          <p>
            {{ t.accuracy }}% benar dari {{ t.attempted }} jawaban ·
            {{ t.samples }} soal berbeda
            <span v-if="t.next_review">· Review {{ date(t.next_review) }}</span>
          </p>
          <nav>
            <NuxtLink
              :to="
                link(t, '/practice/configure/' + t.subject, {
                  mode: 'adaptive',
                })
              "
              >Latihan Adaptif</NuxtLink
            ><NuxtLink :to="link(t, '/quiz')">Quiz Kilat</NuxtLink
            ><NuxtLink
              v-if="t.mistakes"
              :to="
                link(t, '/practice/notebook', {
                  filter: t.due ? 'due' : t.active ? 'active' : 'history',
                })
              "
              >Lihat kesalahan</NuxtLink
            >
          </nav>
        </article>
        <button v-if="topics.length > limit" @click="limit += 6">
          Lihat materi lainnya
        </button>
      </template>
    </template>
  </section>
</template>
<style scoped>
.focus-dashboard{min-height:230px}.focus-plan{min-height:350px}.focus-roadmap{min-height:290px}
@media(prefers-reduced-motion:no-preference){.focus-panel[aria-busy=false]>:not(header){animation:reveal-focus .2s ease-out}@keyframes reveal-focus{from{opacity:.3;transform:translateY(3px)}}}
.focus-panel {
  font-size: 14px;
  overflow-wrap: anywhere;
  border-left: 6px solid #2855bb;
}
header,
nav,
a,
button {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
header {
  justify-content: space-between;
}
h2 {
  font-size: 19px;
  font-weight: 900;
}
nav {
  column-gap: 18px;
}
a,
button {
  min-height: 40px;
  font-weight: 800;
}
a:not(.learning-action),
button {
  color: #1d49a2;
}
button:disabled {
  opacity: 0.55;
}
a:hover,
button:hover {
  text-decoration: underline;
}
</style>
