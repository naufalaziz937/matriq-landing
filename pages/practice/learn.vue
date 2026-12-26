<script setup>
import Answer from '~/components/practice/Answer.vue'
import RichText from '~/components/practice/RichText.vue'
import {describeAnswer} from '~/utils/response'
const mixed=ref('')
import Aids from '~/components/practice/Aids.vue'
import ResultNav from '~/components/practice/ResultNav.vue'
import { usePracticeExit } from '~/composables/usePracticeExit'
import { useAuthStore } from '~/stores/api/auth'
const auth=useAuthStore()
import { useLearning, learningModes } from "~/composables/useLearning";
import { useStudentPage } from "~/composables/useStudentPage";
import KilatCard from "~/components/quiz/KilatCard.vue";
import { ArrowLeft } from "lucide-vue-next";
definePageMeta({ key: (r) => r.fullPath });
const { authorize } = useStudentPage("practice"),
  route = useRoute();
const { ask, error, busy } = useLearning();
const run = ref(),
  mode = route.query.mode || "adaptive";
const card = computed(() => run.value?.card);
usePracticeExit(()=>!!card.value)
watch(()=>run.value?.index,()=>{mixed.value=''})
const options = computed(() => card.value?.options || []);
const grouped = computed(() => {
  const groups = new Map();
  run.value?.deck?.forEach((q, i) => {
    const k = q.subtest;
    if (!groups.has(k))
      groups.set(k, {
        name: k,
        total: 0,
        right: 0,
        topics: new Map(),
        seconds: 0,
      });
    const g = groups.get(k),
      a = run.value.answers[i];
    g.total++;
    g.right += Number(a.correct);
    g.seconds += a.seconds;
    if (!g.topics.has(q.category))
      g.topics.set(q.category, { name: q.category, total: 0, right: 0 });
    const t = g.topics.get(q.category);
    t.total++;
    t.right += Number(a.correct);
  });
  return [...groups.values()]
    .map((g) => ({ ...g, accuracy: Math.round((g.right * 100) / g.total) }))
    .sort((a, b) => a.accuracy - b.accuracy);
});
async function load() {
  const q = route.query;
  run.value = q.id
    ? await ask("view", { id: Number(q.id) })
    : await ask("start", {
        ...q,
        mode,
        count: Number(q.count || 10),
        full: q.full === "1",
      });
}
async function answer(a) {
  const result = await ask("answer", {
    id: run.value.id,
    index: run.value.index,
    answer: a,
  });
  if (result) {
    run.value = result;
    if (result.deck && !route.query.id)
      await navigateTo(
        { path: "/practice/learn", query: { id: result.id } },
        { replace: true },
      );
  }
}
onMounted(async () => {
  if (await authorize()) await load();
});
</script>
<template>
  <div class="learning-page session space-y-4">
    <ResultNav v-if="run?.deck&&!card"/>
    <NuxtLink v-else class="inline-flex gap-2 items-center font-bold" to="/practice"
      ><ArrowLeft :size="18" />Latihan Soal</NuxtLink
    >
    <h1>{{ learningModes[run?.mode || mode] }}</h1>
    <div v-if="error" role="alert" class="learning-card">
      {{ error }}
      <button class="learning-action" @click="load">Muat ulang</button>
    </div>
    <MatriqLoader v-if="busy && !run" size="large" label="Menyiapkan sesi" />
    <template v-if="card">
      <div class="flex flex-wrap gap-2"><Aids :subject="card.subject||card.subtest" :storage-key="'learn:'+auth.user.user_id+':'+run.id+':'+run.index"/></div>
      <div>
        <strong>{{ card.subject }} · {{ card.category }}</strong> ·
        {{ run.index + 1 }} / {{ run.total }}
        <progress
          class="learning-progress"
          :max="run.total"
          :value="run.index"
        />
      </div>
      <section v-if="['short','multi','matrix'].includes(card.type)" class="learning-card">
<RichText :text="card.question"/><img v-if="card.image" :src="card.image" alt="Gambar soal"/>
<Answer v-model="mixed" :kind="card.type" :options="card.options" :locked="busy"/>
<button class="learning-action" :disabled="busy||!mixed" @click="answer(mixed)">Jawab</button>
</section>
      <KilatCard
        v-else-if="
          card.type !== 'multiple_choice' &&
          Array.isArray(card.options) &&
          card.options.every((o) => typeof o === 'string')
        "
        :key="run.index"
        :card="{ ...card, q: card.question, media: card.image }"
        :locked="busy"
        @answer="answer"
      />
      <section v-else class="learning-card space-y-3">
        <h2>{{ card.question }}</h2>
        <img v-if="card.image" :src="card.image" alt="Gambar soal" />
        <button
          v-for="(option, i) in options"
          :key="i"
          class="option"
          :disabled="busy"
          @click="answer(option.key || String.fromCharCode(65 + Number(i)))"
        >
          <b>{{ option.key || String.fromCharCode(65 + Number(i)) }}</b
          >{{ option.text || option }}
        </button>
        <form
          v-if="!options.length"
          @submit.prevent="answer($event.target.elements.response.value)"
        >
          <input
            name="response"
            aria-label="Jawaban"
            required
            class="border rounded-xl p-3"
          /><button class="learning-action" :disabled="busy">Jawab</button>
        </form>
      </section>
      <p>
        Jawaban disimpan satu per satu. Buka kembali mode ini untuk melanjutkan
        sesi.
      </p>
    </template>
    <template v-else-if="run?.deck">
      <header class="learning-card">
        <img class="float-right w-20" src="/mascot/thumbs.svg" alt="" />
        <h2>
          {{ run.answers.filter((a) => a.correct).length }} dari
          {{ run.total }} benar
        </h2>
        <p v-if="run.mode === 'diagnostic'">
          Hasil awal untuk memilih materi belajar. Ini bukan prediksi skor UTBK.
        </p>
        <p
          v-if="
            grouped.length > 1 &&
            grouped[0].accuracy !== grouped.at(-1).accuracy
          "
        >
          Akurasi tertinggi di {{ grouped.at(-1).name }}. Mulai pengulangan dari
          {{ grouped[0].name }}.
        </p>
        <p v-if="grouped.some((g) => g.total < 5)">
          Belum cukup data untuk menilai penguasaan subtes dengan kurang dari
          lima soal.
        </p>
      </header>
      <section
        v-for="g in grouped"
        :key="g.name"
        class="learning-card space-y-2"
      >
        <h2>{{ g.name }} · {{ g.accuracy }}%</h2>
        <p>
          {{ g.right }} dari {{ g.total }} benar ·
          {{ Math.round(g.seconds / g.total) }} detik per soal, termasuk jeda
        </p>
        <p v-for="t in g.topics.values()" :key="t.name">
          {{ t.name }} · {{ t.right }}/{{ t.total }} benar
        </p>
        <nav>
          <NuxtLink :to="'/practice/configure/' + g.name + '?mode=adaptive'"
            >Latihan Adaptif</NuxtLink
          ><NuxtLink :to="'/quiz?subject=' + g.name">Quiz Kilat</NuxtLink>
        </nav>
      </section>
      <nav>
        <NuxtLink to="/roadmap">Lihat roadmap</NuxtLink
        ><NuxtLink to="/study-plan">Atur Study Plan</NuxtLink
        ><NuxtLink to="/practice/notebook">Buku Kesalahan</NuxtLink>
      </nav>
      <h2 id="review" tabindex="-1" class="scroll-mt-24">Pembahasan</h2>
      <details v-for="(q, i) in run.deck" :key="i" class="learning-card">
        <summary>
          {{ i + 1 }} · {{ run.answers[i].correct ? "Benar" : "Salah" }} ·
          {{ q.question }}
        </summary>
        <p>Jawabanmu · {{ run.answers[i].input }}</p>
        <p>Kunci · {{ describeAnswer(q,q.correct_answer) }}</p>
        <p>{{ q.explanation }}</p>
        <img
          v-if="q.explanation_image_url"
          :src="q.explanation_image_url"
          alt="Pembahasan"
        />
      </details>
    </template>
  </div>
</template>
<style scoped>
.session {
  max-width: 800px;
  margin: auto;
  color: var(--learn-ink);
  overflow-wrap: anywhere;
}
h1 {
  font-weight: 900;
  font-size: 25px;
}
h2,
summary {
  font-size: 18px;
  font-weight: 800;
  white-space: pre-line;
}
summary {
  cursor: pointer;
}
p {
  font-size: 14px;
  white-space: pre-line;
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
nav a,
.option {
  font-weight: 700;
  background: white;
  border: 2px solid #122e69;
  border-radius: 12px;
  padding: 10px 14px;
  box-shadow: 2px 3px #122e69;
}
nav a {
  background: #ffd039;
  font-size: 14px;
}
.option {
  display: flex;
  gap: 14px;
  text-align: left;
  width: 100%;
  white-space: pre-line;
}
.option:hover,
.option:focus-visible {
  background: #e0edff;
}
b {
  color: var(--learn-primary);
}
</style>
