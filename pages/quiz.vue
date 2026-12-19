<script setup>
const KilatPrompt = defineAsyncComponent(
  () => import("~/components/quiz/KilatPrompt.vue"),
);
import { useAuthStore } from "~/stores/api/auth";
import { Clock3, ChartColumn, Check, X, Download, Plus } from "lucide-vue-next";
const exporter = ref(null),
  scope = ref("template"),
  exportSubject = ref(0),
  exportTopic = ref(0);
function openExport() {
  scope.value = "template";
  exportSubject.value =
    filters.category || nodes.value.find((n) => !n.parent)?.id;
  exportTopic.value = filters.topic || 0;
  error.value = "";
  exporter.value.showModal();
}
function downloadQuiz() {
  act(async () => {
    const params =
      scope.value === "filters"
        ? { ...filters }
        : { category: exportSubject.value, topic: exportTopic.value };
    const data = await api("xlsx", { scope: scope.value, ...params });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    link.download =
      scope.value === "template"
        ? "matriq_template_quiz.xlsx"
        : "matriq_quiz.xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    exporter.value.close();
  });
}
const KilatCard = defineAsyncComponent(
  () => import("~/components/quiz/KilatCard.vue"),
);
useHead({ title: "Quiz Kilat | Matriq" });
const auth = useAuthStore(),
  baseURL = useRuntimeConfig().public.apiBase;
const student = computed(() => Number(auth.user?.role) === 2);
const lengths = [
  [5, "Pemanasan"],
  [10, "Latihan singkat"],
  [15, "Latihan reguler"],
  [20, "Tantangan"],
  [50, "Latihan lengkap"],
];
const subjects = {
  PU: "Penalaran Umum",
  PPU: "Pengetahuan dan Pemahaman Umum",
  PBM: "Pemahaman Bacaan dan Menulis",
  PK: "Pengetahuan Kuantitatif",
  LBI: "Literasi Bahasa Indonesia",
  LBE: "Literasi Bahasa Inggris",
  PM: "Penalaran Matematika",
};
function selectSubject(id) {
  filters.category = id;
  filters.topic = 0;
  browse();
}
const labels = {
  Santai: "Santai",
  Speed: "Kejar waktu",
  Review: "Ulangi kesalahan",
  Mastery: "Penguasaan materi",
  Daily: "Kuis harian",
};
const desc = {
  Endless:
    "Kartu diacak lagi setelah satu putaran. Hasil latihan ini tidak disimpan.",
  Santai: "Kerjakan tanpa batas waktu. Pembahasan tersedia di akhir kuis.",
  Speed: "Waktu tetap berjalan jika halaman ditutup.",
  Review: "Hanya kartu yang terakhir dijawab salah.",
  Mastery: "Kartu baru dan yang sudah waktunya diulang.",
  Daily: "Satu tantangan per hari, berganti pukul 00.00 WIB.",
};
const rows = ref([]),
  nodes = ref([]),
  tab = ref("Paket"),
  stats = ref({ topics: [], rows: [] }),
  page = ref(1),
  busy = ref(false),
  error = ref(""),
  run = ref(null),
  feedback = ref(null),
  remaining = ref(0),
  paused = ref(false),
  picked = ref(null),
  mode = ref("Santai"),
  count = ref(1),
  pending = ref(null),
  editor = ref(null);
const filters = reactive({
  category: 0,
  topic: 0,
  level: "",
  search: "",
  filter: "",
  az: false,
});
const topics = computed(() =>
  nodes.value.filter(
    (n) => n.parent && (!filters.category || n.parent === filters.category),
  ),
);
const node = (id) => nodes.value.find((n) => n.id === id) || {};
const code = (p) => node(node(p.topic).parent).name;
const total = computed(
  () => (tab.value === "Paket" ? rows.value : stats.value.rows)[0]?.total || 0,
);
const sum = (k) => stats.value.topics.reduce((a, t) => a + Number(t[k]), 0);
const trend = computed(() =>
  stats.value.rows.filter((r) => r.done && r.accuracy != null).reverse(),
);
const aggregate = computed(() => {
  const x = {};
  for (const t of stats.value.topics) x[t.code] = (x[t.code] || 0) + t.count;
  return x;
});
const recommended = computed(
  () =>
    rows.value.find((r) => r.stats.active) ||
    rows.value.find((r) => r.memory.wrong) ||
    rows.value.find((r) => !r.stats.count) ||
    rows.value[0],
);
const result = ref(null);
async function loadResult() {
  const { rows: matches } = await api("catalog", {
    id: run.value.pack,
    search: run.value.title,
  });
  result.value = matches.find((p) => p.id === run.value.pack);
}
function readable(answer, value) {
  if (value == null || value === "Waktu habis") return value;
  if (answer.type === "match" && answer.left) {
    const right = value.split("|");
    return answer.left
      .map((term, i) => term + " = " + (right[i] ?? ""))
      .join("\n");
  }
  if (answer.type === "sort" || (!answer.type && value.includes("|")))
    return value.split("|").join(" → ");
  return value;
}
const key = () => "kilat:" + auth.user?.user_id;
let deadline = 0,
  tick;
async function api(op, data = {}) {
  const res = await $fetch("/quiz", {
    baseURL,
    method: "POST",
    headers: { Authorization: "Bearer " + auth.token },
    body: { ...data, op },
    retry: 0,
  });
  return res.data;
}
async function act(fn) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    await fn();
  } catch (e) {
    error.value =
      e.data?.message || "Koneksi terganggu. Coba lagi saat terhubung.";
  } finally {
    busy.value = false;
  }
}
async function load(n = 1) {
  page.value = n;
  if (tab.value === "Paket") {
    const v = await api("catalog", { ...filters, page: n });
    rows.value = v.rows;
    nodes.value = v.nodes;
  } else stats.value = await api("stats", { page: n });
}
function studio(id) {
  act(async () => {
    editor.value = id
      ? await api("edit", { id })
      : {
          topic: topics.value[0]?.id,
          spec: {
            title: "",
            level: "Dasar",
            points: 10,
            seconds: 60,
            shuffle: true,
            flex: true,
            delayed: false,
            modes: Object.keys(labels),
            cards: [
              {
                type: "swipe",
                difficulty: 3,
                q: "",
                options: ["", ""],
                key: "",
                why: "",
                media: "",
              },
            ],
          },
        };
  });
}
function browse(t = "Paket", n = 1) {
  if (busy.value) return;
  tab.value = t;
  editor.value = null;
  act(() => load(n));
}
function choose(p) {
  picked.value = p;
  mode.value = p.modes[0];
  count.value = p.flex && p.size >= 10 ? 10 : p.size;
}
function receive(v) {
  if (v.done) reviewFilter.value = "Semua";
  result.value = null;
  run.value = v;
  paused.value = false;
  picked.value = null;
  pending.value = null;
  deadline = Date.now() + (v.end - v.now) * 1000;
  remaining.value = Math.max(0, v.end - v.now);
  feedback.value = null;
  if (v.done) localStorage.removeItem(key());
  else localStorage.setItem(key(), String(v.id));
}
const reviewFilter = ref("Semua");
const free = computed(() => run.value?.mode === "Endless");
let cycle = [];
function shuffledCycle(size, previous) {
  const order = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (size > 1 && order[0] === previous)
    [order[0], order[1]] = [order[1], order[0]];
  return order;
}
async function freePlay(p, answer) {
  const old = run.value;
  const pack = p?.id ?? old.pack;
  const size = p?.size ?? old.size;
  const order = p || !cycle.length ? shuffledCycle(size, old?.current) : cycle;
  const next = order[0];
  const data = await api("endless", {
    pack,
    rev: old?.rev,
    current: old?.current,
    next,
    answer,
  });
  if (old !== run.value || (p && picked.value?.id !== pack)) return;
  if (data.feedback) {
    feedback.value = data.feedback;
    window.scrollTo(0, 0);
    await new Promise((resolve) =>
      setTimeout(resolve, data.feedback.correct === false ? 850 : 650),
    );
    if (old !== run.value) return;
  }
  cycle = order.slice(1);
  pending.value = null;
  picked.value = null;
  feedback.value = null;
  run.value = {
    right: (old?.right ?? 0) + Number(data.feedback?.correct === true),
    wrong: (old?.wrong ?? 0) + Number(data.feedback?.correct === false),
    mode: "Endless",
    title: p
      ? (nodes.value.find((n) => n.id === p.topic)?.name ?? p.title)
      : old.title,
    pack,
    size,
    current: next,
    rev: data.rev,
    card: data.card,
    index: (old?.index ?? -1) + 1,
  };
  window.scrollTo(0, 0);
}
function start(p, m, n) {
  if (m === "Endless") return act(() => freePlay(p));
  act(async () => {
    receive(await api("start", { pack: p.id, mode: m, count: n }));
    window.scrollTo(0, 0);
  });
}
async function resume(id) {
  receive(await api("resume", { id }));
  if (run.value.done) await loadResult();
}
function answer(value) {
  if (busy.value || paused.value) return;
  const body = { id: run.value.id, index: run.value.index, answer: value };
  pending.value = body;
  if (free.value) return act(() => freePlay(null, value));
  act(async () => {
    const [v] = await Promise.all([
      api("answer", body),
      new Promise((r) => setTimeout(r, 175)),
    ]);
    const mark = v.done ? v.answers?.[body.index] : v.feedback;
    if (mark && mark.input !== "Waktu habis") {
      feedback.value = mark;
      window.scrollTo(0, 0);
      await new Promise((resolve) =>
        setTimeout(resolve, mark.correct === false ? 850 : 650),
      );
    }
    receive(v);
    if (v.done) await loadResult();
  });
}
function retry() {
  if (pending.value) answer(pending.value.answer);
  else if (free.value) flip();
  else if (run.value) act(() => resume(run.value.id));
  else browse(tab.value, page.value);
}
function flip() {
  if (free.value)
    return act(async () => {
      const r = run.value;
      const data = await api("endless", {
        pack: r.pack,
        rev: r.rev,
        current: r.current,
        flip: true,
      });
      r.card = { ...r.card, back: data.back };
    });
  act(async () =>
    receive(await api("flip", { id: run.value.id, index: run.value.index })),
  );
}
function leave() {
  if (free.value) {
    run.value = null;
    pending.value = null;
    feedback.value = null;
    cycle = [];
    error.value = "";
    return;
  }
  if (busy.value) return;
  run.value = null;
  feedback.value = null;
  paused.value = false;
  pending.value = null;
  localStorage.removeItem(key());
  browse();
}
function clock() {
  const v = run.value;
  if (!v?.end || v.done) return;
  remaining.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (!remaining.value && !busy.value && !error.value) act(() => resume(v.id));
}
function online() {
  if (pending.value && !busy.value) retry();
}
function guard(e) {
  if (free.value) return;
  if (run.value && !run.value.done) {
    e.preventDefault();
    e.returnValue = "";
  }
}
onMounted(() => {
  tick = setInterval(clock, 500);
  window.addEventListener("online", online);
  window.addEventListener("beforeunload", guard);
  act(async () => {
    await load();
    const id = Number(localStorage.getItem(key()));
    if (student.value && id)
      try {
        await resume(id);
      } catch (e) {
        if (e.status === 404) localStorage.removeItem(key());
        throw e;
      }
  });
});
onBeforeUnmount(() => {
  clearInterval(tick);
  window.removeEventListener("online", online);
  window.removeEventListener("beforeunload", guard);
});
onBeforeRouteLeave(() => {
  if (free.value) return;
  if (run.value && !run.value.done) {
    paused.value = true;
    return false;
  }
});
</script>
<template>
  <div class="kilat learning-page">
    <div v-if="error" role="alert" class="notice">
      {{ error }} <button :disabled="busy" @click="retry">Coba lagi</button>
    </div>
    <template v-if="run">
      <section v-if="run.done" class="panel finish">
        <img src="/mascot/senang.svg" alt="" width="110" height="110" /><small
          >{{ run.title }} · {{ labels[run.mode] }}</small
        >
        <h1>Tuntas! {{ run.score }} poin</h1>
        <p>
          {{ run.right }} benar · {{ run.wrong }} salah ·
          {{
            run.accuracy == null
              ? "Refleksi mandiri"
              : run.accuracy + "% akurat"
          }}
        </p>
        <p>
          {{ run.duration }} detik ·
          {{ (run.duration / run.size).toFixed(1) }} dtk/kartu · Kombo terbaik
          {{ run.best }}
        </p>
        <p v-if="result">Penguasaan paket {{ result.memory.level || 0 }}%</p>
        <div class="actions">
          <button @click="leave">Semua paket</button
          ><button
            v-if="result?.modes.includes(run.mode) && run.mode !== 'Daily'"
            @click="start(result, run.mode, run.size)"
          >
            Ulangi</button
          ><button
            v-if="result?.modes.includes('Review') && run.wrong"
            class="primary"
            @click="start(result, 'Review', 0)"
          >
            Ulangi kesalahan
          </button>
        </div>
        <p>
          {{
            run.wrong
              ? "Pelajari lagi kartu bertanda salah"
              : "Cek penguasaan topik di Analitik"
          }}
        </p>
        <h2>Pembahasan per soal ({{ run.size }})</h2>
        <div class="actions">
          <button
            v-for="f in ['Semua', 'Benar', 'Salah']"
            :key="f"
            :aria-pressed="reviewFilter === f"
            :class="{ primary: reviewFilter === f }"
            @click="reviewFilter = f"
          >
            {{ f }}
          </button>
        </div>
        <p
          v-if="
            reviewFilter !== 'Semua' &&
            !run.answers.some((a) => a.correct === (reviewFilter === 'Benar'))
          "
        >
          Tidak ada jawaban {{ reviewFilter.toLowerCase() }}.
        </p>
        <div
          v-for="(a, j) in run.answers"
          v-show="
            reviewFilter === 'Semua' || a.correct === (reviewFilter === 'Benar')
          "
          :key="j"
          class="explain"
          :class="{ miss: a.correct === false }"
        >
          <strong
            >{{
              a.correct === null
                ? "Refleksi"
                : a.correct
                  ? "✓ Benar"
                  : "× Salah"
            }}
            · Soal {{ j + 1 }}</strong
          >
          <KilatPrompt :text="a.q" review />
          <p class="answer-line">
            <b>Jawabanmu</b>
            {{
              a.correct === null
                ? ["", "Belum paham", "Agak paham", "Sudah paham"][a.input]
                : readable(a, a.input)
            }}
          </p>
          <p v-if="!a.correct" class="answer-line">
            <b>{{ a.correct === null ? "Ringkasan" : "Kunci" }}</b>{{
              readable(a, a.key)
            }}
          </p>
          <p>{{ a.why }}</p>
        </div>
      </section>
      <section
        v-else
        class="game"
        :class="{
          playing: !paused,
          marked: feedback,
          incorrect: feedback?.correct === false,
        }"
      >
        <template v-if="free">
          <div class="actions">
            <button @click="leave">Keluar</button><b>Tanpa Batas</b>
          </div>
          <h1>{{ run.title }}</h1>
          <p>{{ run.right }} benar · {{ run.wrong }} salah</p>
        </template>
        <template v-else>
          <div class="actions">
            <button @click="paused = true" :disabled="busy">
              {{ run.end ? "Keluar" : "Jeda / keluar" }}</button><b
              v-if="run.end"
              ><Clock3 class="inline" :size="16" /> {{ remaining }} dtk</b
            ><span>{{ run.index }} / {{ run.size }} selesai</span>
          </div>
          <progress
            :value="run.index"
            :max="run.size"
            aria-label="Progres"
          ></progress>
          <h1>{{ run.title }}</h1>
          <p>
            {{ labels[run.mode] }} · Kartu {{ run.index + 1 }}
            <span v-if="run.score != null"
              >· {{ run.score }} poin · {{ run.combo }} benar beruntun</span
            >
          </p>
        </template>
        <div v-if="paused" class="panel">
          <h2>Keluar dari kuis?</h2>
          <p>
            Jawaban tersimpan.
            {{ run.end ? "Timer terus berjalan." : "Lanjutkan dari katalog." }}
          </p>
          <button class="primary" @click="paused = false">Lanjutkan</button>
          <button @click="leave">Ke katalog</button>
        </div>
        <div
          v-else-if="feedback"
          class="verdict"
          role="status"
          aria-live="polite"
        >
          <img
            :src="
              feedback.correct === false
                ? '/mascot/cry.svg'
                : '/mascot/senang.svg'
            "
            width="136"
            height="136"
            alt=""
          />
          <component
            :is="feedback.correct === false ? X : Check"
            :size="48"
            :stroke-width="3"
            aria-hidden="true"
          />
          <h2>
            {{
              feedback.correct === null
                ? "Refleksi tersimpan"
                : feedback.correct
                  ? "Benar!"
                  : "Belum tepat"
            }}
          </h2>
        </div>
        <KilatCard
          v-else
          :key="run.id + '-' + run.index"
          :card="run.card"
          :locked="busy"
          @answer="answer"
          @flip="flip"
        />
      </section>
    </template>
    <LazyQuizKilatStudio
      v-else-if="editor && !student"
      :data="editor"
      :api="api"
      :admin="Number(auth.user.role) === 1"
      :nodes="nodes"
      :labels="labels"
      @back="browse()"
      @refresh="act(() => load())"
    />
    <template v-else>
      <header
        v-if="!student"
        class="mb-5 flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 class="font-headline-md text-headline-md text-on-surface">
            Kelola Quiz
          </h1>
          <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            {{
              Number(auth.user.role) === 1
                ? "Periksa draf dan terbitkan kuis untuk siswa."
                : "Siapkan kuis dan kirim draf untuk ditinjau."
            }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <BankAction :disabled="busy" @click="openExport"
            ><Download class="h-4 w-4" />Ekspor Quiz</BankAction
          >
          <BankAction primary :disabled="busy" @click="studio(0)"
            ><Plus class="h-4 w-4" />Buat Quiz</BankAction
          >
        </div>
        <dialog
          ref="exporter"
          aria-labelledby="export-title"
          class="quiz-export"
          @close="error = ''"
          @cancel="busy && $event.preventDefault()"
        >
          <form class="grid gap-4" @submit.prevent="downloadQuiz">
            <h2 id="export-title">Ekspor Quiz</h2>
            <fieldset :disabled="busy" class="grid min-w-0 gap-3">
              <label
                >Cakupan ekspor<select v-model="scope" @change="error = ''">
                  <option value="template">Unduh Template Excel</option>
                  <option value="all">Ekspor Semua Quiz</option>
                  <option value="subject">Ekspor Berdasarkan Subtes</option>
                  <option value="topic">Ekspor Berdasarkan Kategori</option>
                  <option value="filters">
                    Ekspor Berdasarkan Filter Aktif
                  </option>
                </select></label
              >
              <label v-if="['subject', 'topic'].includes(scope)"
                >Subtes<select
                  v-model="exportSubject"
                  @change="exportTopic = 0"
                >
                  <option
                    v-for="s in nodes.filter((n) => !n.parent)"
                    :key="s.id"
                    :value="s.id"
                  >
                    {{ s.name }}
                  </option>
                </select></label
              >
              <label v-if="scope === 'topic'"
                >Kategori<select v-model="exportTopic">
                  <option :value="0" disabled>Pilih kategori</option>
                  <option
                    v-for="t in nodes.filter((n) => n.parent === exportSubject)"
                    :key="t.id"
                    :value="t.id"
                  >
                    {{ t.name }}
                  </option>
                </select></label
              >
              <p v-if="scope === 'template'">
                Satu file untuk tujuh subtes. Isi lembar yang diperlukan, lalu
                unggah lewat Buat Quiz.
              </p>
              <p v-else-if="scope === 'filters'">
                Semua halaman yang sesuai dengan filter katalog akan diekspor.
              </p>
              <p v-else>
                Arsip hanya disertakan jika kamu memilih filter Arsip dan
                mengekspor berdasarkan filter aktif.
              </p>
              <p v-if="error" role="alert">{{ error }}</p>
              <div class="actions">
                <button type="button" @click="exporter.close()">Batal</button
                ><button
                  class="primary"
                  type="submit"
                  :disabled="scope === 'topic' && !exportTopic"
                >
                  {{ busy ? "Menyiapkan file…" : "Unduh XLSX" }}
                </button>
              </div>
            </fieldset>
          </form>
        </dialog>
      </header>
      <header v-else class="banner">
        <h1>Quiz <em>Kilat</em></h1>
        <img
          v-if="student && tab === 'Paket'"
          src="/mascot/senang.svg"
          width="84"
          height="84"
          fetchpriority="high"
          alt=""
        />
      </header>
      <nav class="actions">
        <button
          v-for="t in ['Paket', 'Analitik']"
          :key="t"
          :class="{ primary: t === tab }"
          :aria-pressed="t === tab"
          @click="browse(t)"
        >
          {{ t }}
        </button>
      </nav>
      <template v-if="tab === 'Paket'">
        <div class="subjects" aria-label="Subtes" role="group">
          <button
            v-for="n in [
              { id: 0, name: 'Semua' },
              ...nodes.filter((x) => !x.parent),
            ]"
            :key="n.id"
            :disabled="busy"
            :title="subjects[n.name]"
            :aria-pressed="filters.category === n.id"
            @click="selectSubject(n.id)"
          >
            {{ n.name }}
          </button>
        </div>
        <h2 v-if="filters.category">
          {{
            subjects[node(filters.category).name] || node(filters.category).name
          }}
        </h2>
        <form class="filters" @submit.prevent="browse()">
          <label
            >Pencarian<input
              v-model="filters.search"
              aria-label="Cari paket"
              placeholder="Cari topik atau paket"
          /></label>
          <label
            >Topik<select
              v-model="filters.topic"
              aria-label="Topik"
              @change="browse()"
            >
              <option :value="0">Semua topik</option>
              <option v-for="t in topics" :key="t.id" :value="t.id">
                {{ t.name }}
              </option>
            </select></label
          >
          <label
            >Tingkat<select
              v-model="filters.level"
              aria-label="Level"
              @change="browse()"
            >
              <option value="">Semua level</option>
              <option>Dasar</option>
              <option>Menengah</option>
              <option>Lanjut</option>
            </select></label
          >
          <label
            >Status<select
              v-model="filters.filter"
              aria-label="Status"
              @change="browse()"
            >
              <option value="">
                {{ student ? "Semua status" : "Selain arsip" }}
              </option>
              <option
                v-for="(v, k) in student
                  ? {
                      new: 'Belum dicoba',
                      wrong: 'Ulangi',
                      active: 'Lanjutkan',
                    }
                  : {
                      draft: 'Draf',
                      pending: 'Moderasi',
                      published: 'Terbit',
                      rejected: 'Ditolak',
                      archived: 'Arsip',
                    }"
                :key="k"
                :value="k"
              >
                {{ v }}
              </option>
            </select></label
          >
          <button
            type="button"
            @click="
              filters.az = !filters.az;
              browse();
            "
          >
            {{ filters.az ? "A–Z" : "Terbaru" }} ⇅</button
          ><button class="primary">Cari</button>
        </form>
        <p v-if="busy" role="status">Memuat…</p>
        <p v-else-if="!rows.length">
          {{
            filters.search ||
            filters.category ||
            filters.topic ||
            filters.level ||
            filters.filter
              ? "Tidak ada paket yang cocok. Coba ubah filter."
              : "Belum ada paket kuis. Paket baru akan muncul di sini setelah diterbitkan."
          }}
        </p>
        <div class="shelf" :class="{ staff: !student }">
          <article v-for="p in rows" :key="p.id" class="panel">
            <b class="subject">{{ code(p) }}</b>
            <div>
              <h2>{{ p.title }}</h2>
              <p>
                {{ node(p.topic).name }} · {{ p.level }} · {{ p.size }} kartu
              </p>
              <small v-if="student && recommended === p">Rekomendasi</small>
            </div>
            <template v-if="student"
              ><div>
                <progress
                  :value="p.memory.level || 0"
                  max="100"
                  aria-label="Penguasaan paket"
                />
                <p>
                  Penguasaan {{ p.memory.level || 0 }}% ·
                  {{ p.memory.wrong }} salah
                </p>
              </div>
              <div class="actions">
                <button class="primary" @click="choose(p)">Main</button
                ><button
                  v-if="p.stats.active"
                  @click="act(() => resume(p.stats.active))"
                >
                  Lanjutkan
                </button>
              </div></template
            >
            <template v-else
              ><div>
                <b>{{ p.status }}</b>
                <p>{{ p.reason }}</p>
                <p>
                  {{ p.stats.count }} selesai
                  <span v-if="p.stats.accuracy != null"
                    >· {{ p.stats.accuracy }}% akurat</span
                  >
                </p>
              </div>
              <button @click="studio(p.id)">Buka studio</button>
            </template>
          </article>
        </div>
      </template>
      <template v-else>
        <div class="panel report">
          <h2>
            <ChartColumn class="inline" /> {{ sum("count") }} kuis selesai
          </h2>
          <p>
            Hari ini {{ sum("today") }} · 7 hari {{ sum("week") }}
            <span v-if="student">· {{ stats.streak }} hari beruntun</span>
          </p>
          <div class="actions">
            <small v-for="(v, k) in aggregate" :key="k"
              >{{ k }} · {{ v }}</small
            >
          </div>
          <h2 v-if="trend.length">Akurasi kuis di halaman ini (%)</h2>
          <p v-else>Belum ada hasil yang bisa dibandingkan.</p>
          <div v-if="trend.length" class="bars">
            <span
              v-for="r in trend"
              :key="r.id"
              :style="{ height: r.accuracy + '%' }"
              :title="r.title"
              >{{ r.accuracy }}</span
            >
          </div>
          <h2 v-if="stats.topics.length">Akurasi per topik</h2>
          <div v-for="t in stats.topics" :key="t.topic + t.code">
            <p>
              {{ t.code }} · {{ t.topic }} ·
              {{ t.accuracy == null ? "Refleksi" : t.accuracy + "% akurat" }} ·
              {{ t.wrong }} salah
            </p>
            <progress :value="t.accuracy || 0" max="100" />
          </div>
        </div>
        <h2>Riwayat</h2>
        <div class="panel history" v-for="r in stats.rows" :key="r.id">
          <strong>{{ r.title }}</strong> {{ r.date }} · {{ r.mode }} ·
          {{ r.done ? r.score + " poin" : "Berlangsung" }}
          <button
            v-if="student"
            @click="
              tab = 'Paket';
              act(() => resume(r.id));
            "
          >
            {{ r.done ? "Hasil" : "Lanjutkan" }}
          </button>
        </div>
      </template>
      <div v-if="total > 12" class="actions">
        <button :disabled="page === 1" @click="browse(tab, page - 1)">
          Sebelumnya</button
        >{{ page
        }}<button :disabled="page * 12 >= total" @click="browse(tab, page + 1)">
          Berikutnya
        </button>
      </div>
      <dialog
        v-if="picked"
        :ref="
          (el) => {
            if (el && !el.open) el.showModal();
          }
        "
        @cancel.prevent="picked = null"
        class="veil"
        @click.self="picked = null"
        @keydown.esc="picked = null"
      >
        <section
          class="panel"
          role="dialog"
          aria-modal="true"
          aria-label="Atur kuis"
        >
          <h2>{{ picked.title }}</h2>
          <div class="actions">
            <button
              v-for="m in [...picked.modes, 'Endless']"
              :key="m"
              :aria-pressed="m === mode"
              :class="{ primary: m === mode }"
              @click="mode = m"
            >
              {{ m === "Endless" ? "Tanpa Batas" : labels[m] }}
            </button>
          </div>
          <p>
            {{ desc[mode] }}
            {{ mode === "Speed" ? picked.seconds + " detik" : "" }}
          </p>
          <div
            v-if="picked.flex && mode !== 'Daily' && mode !== 'Endless'"
            class="lengths"
          >
            <button
              v-for="[n, label] in lengths.filter(([n]) => n <= picked.size)"
              :key="n"
              :aria-pressed="count === n"
              @click="count = n"
            >
              {{ n }} soal · {{ label }}
            </button>
            <p v-if="['Mastery', 'Review'].includes(mode)">
              Jumlah soal mengikuti kartu yang perlu diulang.
            </p>
            <label
              >Jumlah kartu<input
                v-model.number="count"
                type="number"
                :max="picked.size"
                min="1"
            /></label>
          </div>
          <p role="alert" v-if="error">{{ error }}</p>
          <div class="actions">
            <button @click="picked = null">Batal</button
            ><button
              class="primary"
              :disabled="
                busy ||
                (mode !== 'Daily' &&
                  mode !== 'Endless' &&
                  (!Number.isInteger(count) ||
                    count < 1 ||
                    count > picked.size))
              "
              @click="start(picked, mode, count)"
            >
              Mulai kuis
            </button>
          </div>
        </section>
      </dialog>
    </template>
  </div>
</template>
<style>
.kilat .game.marked {
  background: #d1fae5;
  color: #064e3b;
  border-radius: 18px;
  padding: 12px;
}
.kilat .game.marked.incorrect {
  background: #ffe4e6;
  color: #881337;
}
.kilat .verdict {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 8px;
  min-height: 45vh;
}
.kilat .verdict img {
  width: 136px;
  height: 136px;
  object-fit: contain;
}
@media (prefers-reduced-motion: no-preference) {
  .kilat .game {
    transition: background-color 130ms;
  }
  .kilat .verdict svg {
    animation: kilat-pop 250ms ease-out;
  }
  @keyframes kilat-pop {
    from {
      transform: scale(0.6);
    }
    70% {
      transform: scale(1.12);
    }
  }
}
.kilat {
  max-width: 1200px;
  margin: auto;
  padding: clamp(12px, 3vw, 30px);
  color: #18305a;
  font-size: 14px;
  overflow-wrap: anywhere;
}
.kilat h1,
.kilat h2 {
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: -0.025em;
}
.kilat h1 {
  font-size: clamp(25px, 5vw, 38px);
}
.kilat h2 {
  font-size: 19px;
}
.kilat p {
  line-height: 1.6;
}
.kilat .actions,
.kilat .banner {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.kilat .banner {
  color: #103e9c;
  justify-content: space-between;
  padding: 4px 0;
  flex-wrap: nowrap;
}
.kilat .banner h1 {
  font-size: clamp(32px, 5vw, 54px);
  letter-spacing: -0.05em;
}
.kilat .banner em {
  background: #ffda54;
  color: #143577;
  padding: 0 0.16em;
  border-radius: 4px 12px 4px 4px;
}
.kilat .banner img {
  max-width: 30%;
}
.kilat small {
  font-weight: 800;
  color: #764106;
  background: #ffe79a;
  border-radius: 9px;
  padding: 5px 8px;
  font-size: 11px;
}
.kilat nav,
.kilat .filters,
.kilat .notice {
  margin: 18px 0;
}
.kilat .quiz-export {
  margin: auto;
  width: min(28rem, 94vw);
  max-height: 88dvh;
  overflow: auto;
  padding: 1.25rem;
  border: var(--ink-line);
  border-radius: 1rem;
  color: var(--learn-ink);
}
.kilat .quiz-export::backdrop {
  background: #142c5166;
}
.kilat .quiz-export select {
  width: 100%;
}
body:has(.quiz-export[open]) {
  overflow: hidden;
}
.kilat button:not(.bank-action),
.kilat input:not([type="checkbox"]),
.kilat select,
.kilat textarea {
  border-radius: 8px;
  min-height: 44px;
  padding: 10px 14px;
  font: inherit;
  border: 1px solid #d4e1fa;
  background: white;
  min-width: 0;
  max-width: 100%;
}
.kilat button:not(.bank-action) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #194ab5;
  font-weight: 700;
  cursor: pointer;
}
.kilat button:hover {
  outline: 2px solid #194ab5;
  outline-offset: -2px;
}
.kilat button:active {
  transform: translateY(2px);
}
.kilat :is(select, summary, label:has(input[type="checkbox"])) {
  cursor: pointer;
}
.kilat button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.kilat :focus-visible {
  outline: 3px solid #f39228;
  outline-offset: 2px;
}
.kilat button.primary {
  background: #245be0;
  color: white;
  border-color: #245be0;
}
.kilat input:not([type="checkbox"]),
.kilat select,
.kilat textarea {
  display: block;
  width: 100%;
  margin-top: 4px;
}
.kilat label {
  font-weight: 600;
}
.kilat .filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 135px), 1fr));
  gap: 10px;
  align-items: end;
}
.kilat .subjects {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 14px;
}
.kilat .subjects button {
  flex: 1;
  min-width: 64px;
  padding: 6px;
  font-weight: 800;
}
@media (max-width: 600px) {
  .kilat .subjects {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.kilat :is(.subjects, .lengths) button[aria-pressed="true"] {
  background: #ffdf71;
  color: #162f66;
  border-color: #18305a;
  box-shadow: inset 0 -3px #e88418;
}
.kilat .shelf {
  container-type: inline-size;
  background: white;
  border-top: 3px solid #184bb5;
}
.kilat .shelf article {
  grid-template-columns: 55px minmax(0, 1fr) minmax(160px, 22%) auto;
  align-items: center;
  border: 0;
  border-bottom: 1px solid #ccd8ec;
  border-radius: 0;
  margin: 0;
  padding: 17px 12px;
}
.kilat .shelf article:hover {
  background: #f2f7ff;
}
.kilat .shelf small {
  display: inline-block;
  margin-top: 4px;
  border-radius: 3px;
}
.kilat .subject {
  font-weight: 900;
  color: #1544a3;
  border-left: 4px solid #f38b24;
  padding: 9px 6px;
}
.kilat .staff article {
  padding-block: 9px;
}
.kilat .staff h2 {
  font-size: 16px;
}
.kilat .shelf p {
  color: #405171;
  font-size: 13px;
}
.kilat .shelf .actions {
  justify-content: end;
}
.kilat .shelf button {
  min-width: 84px;
}
@container (max-width:680px) {
  .kilat .shelf article {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
  }
  .kilat .subject {
    grid-column: 1/-1;
    padding: 0 7px;
  }
  .kilat .shelf article > div:nth-child(2) {
    grid-column: 1/-1;
  }
  .kilat .shelf .actions {
    flex-direction: column;
  }
}
.kilat .panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
  background: white;
  border: 1px solid #dce7ff;
  border-radius: 12px;
  padding: 20px;
  margin: 10px 0;
}
.kilat .history {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 10px 15px;
  border-radius: 4px;
}
.kilat .history strong {
  margin-right: auto;
}
.kilat .report {
  border-top: 5px solid #194ab5;
}
.kilat .finish .explain {
  text-align: left;
  border-radius: 3px;
  border-left: 4px solid;
}
.kilat .finish .actions {
  justify-content: center;
}
.kilat .game h1 {
  font-size: 24px;
}
.kilat .game .explain {
  margin: 24px auto;
  max-width: 580px;
  text-align: left;
  border-top: 5px solid;
}
html:has(.kilat .veil) {
  overflow: hidden;
}
.kilat .lengths {
  display: grid;
  gap: 5px;
}
.kilat progress {
  width: 100%;
  height: 7px;
  accent-color: #2462df;
}
.kilat progress::-webkit-progress-bar {
  background: #e1e9f8;
  border-radius: 3px;
}
.kilat progress::-webkit-progress-value {
  background: #1e52c6;
  border-radius: 3px;
}
.kilat .game,
.kilat .finish {
  max-width: 680px;
  margin: auto;
  text-align: center;
  overflow: hidden;
  padding: 18px 10px;
}
.kilat .game > .actions {
  justify-content: space-between;
}
@media (max-width: 1023px) {
  body:has(.kilat .playing) .floating-support > button {
    display: none;
  }
  .kilat .game {
    padding-bottom: 100px;
  }
}
.kilat .game h1 {
  margin: 15px 0;
}
.kilat .explain {
  padding: 18px;
  background: #e5fbef;
  color: #145936;
  border-radius: 16px;
  animation: pop 0.25s ease-out;
}
.kilat .answer-line,
.kilat .explain strong {
  white-space: pre-line;
}
.kilat .answer-line b {
  display: block;
  font-size: 13px;
  margin-top: 6px;
}
.kilat .explain img,
.kilat .finish img {
  margin: auto;
}
.kilat .miss,
.kilat .notice {
  background: #ffede4;
  color: #963b0b;
  border-radius: 16px;
  padding: 16px;
}
.kilat .veil {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  color: inherit;
  grid-template-columns: minmax(0, 1fr);
  position: fixed;
  inset: 0;
  background: #10274e77;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 16px;
}
.kilat .veil section {
  width: min(460px, 100%);
  max-height: 88dvh;
  overflow: auto;
}
.kilat .bars {
  display: flex;
  align-items: end;
  height: 112px;
  margin-top: 20px;
  gap: 4px;
}
.kilat .bars span {
  background: #ffdb69;
  min-height: 16px;
  color: #163670;
  font-size: 12px;
  line-height: 16px;
  text-indent: 0;
  display: flex;
  justify-content: center;
  flex: 1;
  text-align: center;
  border-radius: 6px 6px 0 0;
}
@keyframes pop {
  from {
    transform: translateY(5px);
    opacity: 0.6;
  }
}
@media (prefers-reduced-motion: reduce) {
  .kilat * {
    animation: none !important;
    transition: none !important;
  }
}
</style>
