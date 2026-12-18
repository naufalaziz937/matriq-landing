<script setup>
import { useAuthStore } from "~/stores/api/auth";
import {
  Zap,
  Clock3,
  ArrowRight,
  BookOpen,
  Languages,
  Sigma,
  Brain,
  ChartColumn,
  Calculator,
  Lightbulb,
} from "lucide-vue-next";
import KilatCard from "~/components/quiz/KilatCard.vue";
const auth = useAuthStore(),
  baseURL = useRuntimeConfig().public.apiBase;
const student = computed(() => Number(auth.user?.role) === 2);
const icons = {
  PU: Brain,
  PPU: Lightbulb,
  PBM: BookOpen,
  PK: Calculator,
  LBI: BookOpen,
  LBE: Languages,
  PM: Sigma,
};
const labels = {
  Santai: "Santai",
  Speed: "Speed Challenge",
  Review: "Review Kesalahan",
  Mastery: "Mastery Mode",
  Daily: "Daily Quiz",
};
const desc = {
  Santai: "Tanpa batas waktu. Pahami setiap pembahasan.",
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
const result = computed(() => rows.value.find((x) => x.id === run.value?.pack));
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
  count.value = p.size;
}
function receive(v, show = false) {
  run.value = v;
  paused.value = false;
  picked.value = null;
  pending.value = null;
  deadline = Date.now() + (v.end - v.now) * 1000;
  remaining.value = Math.max(0, v.end - v.now);
  feedback.value = show && !v.done ? v.feedback : null;
  if (v.done) localStorage.removeItem(key());
  else localStorage.setItem(key(), String(v.id));
}
function start(p, m, n) {
  act(async () => {
    receive(await api("start", { pack: p.id, mode: m, count: n }));
    window.scrollTo(0, 0);
  });
}
async function resume(id) {
  receive(await api("resume", { id }));
  if (run.value.done) await load();
}
function answer(value) {
  if (busy.value || paused.value) return;
  const body = { id: run.value.id, index: run.value.index, answer: value };
  pending.value = body;
  act(async () => {
    const [v] = await Promise.all([
      api("answer", body),
      new Promise((r) => setTimeout(r, 175)),
    ]);
    receive(v, true);
    if (v.done) await load();
  });
}
function retry() {
  if (pending.value) answer(pending.value.answer);
  else if (run.value) act(() => resume(run.value.id));
  else browse(tab.value, page.value);
}
function flip() {
  act(async () =>
    receive(await api("flip", { id: run.value.id, index: run.value.index })),
  );
}
function leave() {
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
        <img src="/mascot/senang.svg" alt="" width="110" /><small
          >{{ run.title }} · {{ run.mode }}</small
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
          ><button v-if="result" @click="start(result, run.mode, run.size)">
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
          Berikutnya ·
          {{
            run.wrong
              ? "Pelajari lagi kartu bertanda salah"
              : rows.find((r) => r.id !== run.pack)?.title ||
                "Cek penguasaan topik"
          }}
        </p>
        <h2>Pembahasan</h2>
        <div
          v-for="(a, j) in run.answers"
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
            · {{ a.q }}</strong
          >
          <p>
            Jawabanmu
            {{
              a.correct === null
                ? ["", "Belum paham", "Agak paham", "Sudah paham"][a.input]
                : a.input
            }}
            · Kunci {{ a.key }}
          </p>
          <p>{{ a.why }}</p>
        </div>
      </section>
      <section v-else class="game">
        <div class="actions">
          <button @click="paused = true" :disabled="busy">
            {{ run.end ? "Keluar" : "Jeda / keluar" }}</button><b v-if="run.end"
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
            >· {{ run.score }} poin · 🔥 ×{{ run.combo }}</span
          >
        </p>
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
          class="panel explain"
          :class="{ miss: feedback.correct === false }"
          aria-live="polite"
        >
          <img
            :src="
              feedback.correct === false
                ? '/mascot/cry.svg'
                : '/mascot/senang.svg'
            "
            width="90"
            alt=""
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
          <strong>{{ feedback.key }}</strong>
          <p>{{ feedback.why }}</p>
          <button class="primary" @click="feedback = null">Lanjut →</button>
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
      <header class="banner">
        <div>
          <small
            >⚡ MATRIQ · {{ student ? "BELAJAR SINGKAT" : "STUDIO" }}</small
          >
          <h1>Quiz Kilat</h1>
          <p>
            {{
              student
                ? "Satu kartu, satu konsep."
                : "Susun paket belajar interaktif."
            }}
          </p>
        </div>
        <img src="/mascot/senang.svg" width="112" height="112" alt="" />
      </header>
      <nav class="actions">
        <button
          v-for="t in ['Paket', 'Analitik']"
          :key="t"
          :class="{ primary: t === tab }"
          @click="browse(t)"
        >
          {{ t }}
        </button>
        <button v-if="!student" @click="studio(0)">+ Buat paket</button>
      </nav>
      <template v-if="tab === 'Paket'">
        <form class="filters" @submit.prevent="browse()">
          <input
            v-model="filters.search"
            aria-label="Cari paket"
            placeholder="Cari topik atau paket"
          />
          <select
            v-model="filters.category"
            aria-label="Subtes"
            @change="
              filters.topic = 0;
              browse();
            "
          >
            <option :value="0">Semua subtes</option>
            <option
              v-for="n in nodes.filter((x) => !x.parent)"
              :key="n.id"
              :value="n.id"
            >
              {{ n.name }}
            </option>
          </select>
          <select v-model="filters.topic" aria-label="Topik" @change="browse()">
            <option :value="0">Semua topik</option>
            <option v-for="t in topics" :key="t.id" :value="t.id">
              {{ t.name }}
            </option>
          </select>
          <select v-model="filters.level" aria-label="Level" @change="browse()">
            <option value="">Semua level</option>
            <option>Dasar</option>
            <option>Menengah</option>
            <option>Lanjut</option>
          </select>
          <select
            v-model="filters.filter"
            aria-label="Status"
            @change="browse()"
          >
            <option value="">Semua status</option>
            <option
              v-for="(v, k) in student
                ? { new: 'Belum dicoba', wrong: 'Ulangi', active: 'Lanjutkan' }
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
          </select>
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
        <p v-else-if="!rows.length">Belum ada paket yang cocok.</p>
        <div class="shelf">
          <article v-for="p in rows" :key="p.id" class="panel">
            <div class="actions">
              <component :is="icons[code(p)] || Zap" class="symbol" /><b
                >{{ code(p) }} · {{ p.level }}</b
              ><small v-if="student && recommended === p">Rekomendasi</small>
            </div>
            <h2>{{ p.title }}</h2>
            <p>{{ node(p.topic).name }} · {{ p.size }} kartu</p>
            <template v-if="student"
              ><progress
                :value="p.memory.level || 0"
                max="100"
                aria-label="Penguasaan paket"
              />
              <p>
                Penguasaan {{ p.memory.level || 0 }}% ·
                {{ p.memory.wrong }} salah
              </p>
              <div class="actions">
                <button class="primary" @click="choose(p)">
                  Main <ArrowRight :size="16" /></button
                ><button
                  v-if="p.stats.active"
                  @click="act(() => resume(p.stats.active))"
                >
                  Lanjutkan
                </button>
              </div></template
            >
            <template v-else
              ><b>{{ p.status }}</b>
              <p>{{ p.reason }}</p>
              <p>
                {{ p.stats.count }} selesai · {{ p.stats.accuracy ?? "—" }}%
                akurasi
              </p>
              <button @click="studio(p.id)">Buka studio</button>
            </template>
          </article>
        </div>
      </template>
      <template v-else>
        <div class="panel">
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
          <h2>Tren akurasi · halaman ini</h2>
          <div class="bars">
            <span
              v-for="r in trend"
              :key="r.id"
              :style="{ height: Math.max(20, r.accuracy) + '%' }"
              :title="r.title"
              >{{ r.accuracy }}</span
            >
          </div>
          <h2>Topik · terkuat ke terlemah</h2>
          <div v-for="t in stats.topics" :key="t.topic + t.code">
            <p>
              {{ t.code }} · {{ t.topic }} · {{ t.accuracy ?? "—" }}% akurat ·
              {{ t.wrong }} salah
            </p>
            <progress :value="t.accuracy || 0" max="100" />
          </div>
        </div>
        <h2>Riwayat</h2>
        <div class="panel" v-for="r in stats.rows" :key="r.id">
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
      <div
        v-if="picked"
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
          <label
            >Mode<select v-model="mode">
              <option v-for="m in picked.modes" :key="m" :value="m">
                {{ labels[m] }}
              </option>
            </select></label
          >
          <p>
            {{ desc[mode] }}
            {{ mode === "Speed" ? picked.seconds + " detik" : "" }}
          </p>
          <label v-if="picked.flex && mode !== 'Daily'"
            >Jumlah kartu<input
              v-model.number="count"
              type="number"
              :max="picked.size"
              min="1"
          /></label>
          <p role="alert" v-if="error">{{ error }}</p>
          <div class="actions">
            <button @click="picked = null">Batal</button
            ><button
              class="primary"
              :disabled="busy || count < 1 || count > picked.size"
              @click="start(picked, mode, count)"
            >
              Mulai kuis
            </button>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
<style>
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
  background: #194ab5;
  color: white;
  justify-content: space-between;
  padding: 18px 5%;
  border-radius: 28px;
  flex-wrap: nowrap;
}
.kilat .banner h1 {
  margin: 8px 0;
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
.kilat button,
.kilat input:not([type="checkbox"]),
.kilat select,
.kilat textarea {
  border-radius: 14px;
  min-height: 44px;
  padding: 10px 14px;
  font: inherit;
  border: 1px solid #d4e1fa;
  background: white;
  min-width: 0;
  max-width: 100%;
}
.kilat button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #194ab5;
  font-weight: 700;
  cursor: pointer;
}
.kilat button:hover {
  border-color: #3274fa;
}
.kilat button:disabled {
  opacity: 0.55;
  cursor: default;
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
.kilat .filters,
.kilat .shelf {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 155px), 1fr));
  gap: 10px;
  align-items: end;
}
.kilat .shelf {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
  align-items: stretch;
  gap: 18px;
}
.kilat .panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
  background: white;
  border: 1px solid #dce7ff;
  border-radius: 24px;
  padding: 20px;
  box-shadow: 0 6px 24px #1f459008;
  margin: 10px 0;
}
.kilat .symbol {
  border-radius: 14px;
  background: #e5efff;
  color: #245be0;
  padding: 9px;
  width: 42px;
  height: 42px;
}
.kilat progress {
  width: 100%;
  height: 12px;
  accent-color: #2462df;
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
  gap: 4px;
}
.kilat .bars span {
  background: #245be0;
  color: white;
  font-size: 10px;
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
