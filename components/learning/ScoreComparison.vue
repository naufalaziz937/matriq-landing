<script setup>
import { useUserTryoutRecapStore } from "~/stores/api/userTryoutRecap";
import {
  scoreKeys,
  scoreLabel,
  activeCode,
  selectionYear,
} from "~/utils/curriculum";
import { usePlanning, savePlanningFile } from "~/composables/usePlanning";
const store = useUserTryoutRecapStore();
const { call } = usePlanning();
const all = ref([]),
  loading = ref(false),
  error = ref(""),
  from = ref(""),
  to = ref(""),
  platform = ref(""),
  query = ref(""),
  key = ref("total_score"),
  sort = ref("new"),
  page = ref(0),
  minimum = ref(3),
  selected = ref([]);
async function read() {
  if (loading.value || all.value.length) return;
  loading.value = true;
  error.value = "";
  try {
    const config = await call("init");
    minimum.value = Number(config?.rules?.[selectionYear]?.minimum || 3);
    const rows = [];
    let n = 1;
    while (true) {
      const { data } = await store.request("/history", {
        query: { page: n, limit: 100 },
      });
      rows.push(...data.recaps);
      if (n >= data.pagination.total_pages) break;
      n++;
    }
    all.value = rows;
  } catch {
    error.value =
      "Riwayat gagal dimuat.";
  } finally {
    loading.value = false;
  }
}
const filtered = computed(() =>
  all.value.filter(
    (x) =>
      (!platform.value || platform.value === x.platform) &&
      (!from.value || x.recap_at.slice(0, 10) >= from.value) &&
      (!to.value || x.recap_at.slice(0, 10) <= to.value) &&
      [x.tryout_name, x.platform, x.notes]
        .join(" ")
        .toLowerCase()
        .includes(query.value.toLowerCase()),
  ),
);
const compare = computed(() =>
  filtered.value.filter(
    (x) => !selected.value.length || selected.value.includes(x.recap_id),
  ),
);
const mixed = computed(
  () => new Set(compare.value.map((x) => x.platform)).size > 1,
);
const values = (k) =>
  compare.value
    .map((x) => x[k])
    .filter((x) => x != null)
    .map(Number);
const avg = (arr) =>
  arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null;
const fmt = (n) =>
  n == null ? "—" : Number(n.toFixed(2)).toLocaleString("id-ID");
const stats = computed(() => {
  const a = values(key.value);
  const mean = avg(a);
  return a.length
    ? {
        latest: a[0],
        best: Math.max(...a),
        mean,
        delta: a.length > 1 ? a[0] - a.at(-1) : null,
        sd: a.length > 1 ? Math.sqrt(avg(a.map((v) => (v - mean) ** 2))) : null,
      }
    : null;
});
const ranked = computed(() =>
  scoreKeys
    .map((k) => ({ k, avg: avg(values(k)), count: values(k).length }))
    .filter((s) => s.count >= minimum.value)
    .sort((a, b) => a.avg - b.avg),
);
const timeline = computed(() => {
  const months = new Map();
  for (const r of [...compare.value].reverse()) {
    const m = r.recap_at.slice(0, 7);
    if (r[key.value] == null) continue;
    if (!months.has(m)) months.set(m, []);
    months.get(m).push(Number(r[key.value]));
  }
  return [...months].map(([month, a]) => ({ month, score: avg(a) }));
});
const rows = computed(() => {
  const a = [...filtered.value];
  if (sort.value === "old") a.reverse();
  if (sort.value === "high")
    a.sort((x, y) => (y[key.value] ?? -1) - (x[key.value] ?? -1));
  return a;
});
watch([from, to, platform, query], () => {
  page.value = 0;
  selected.value = [];
});
const title = (k) =>
  k === "total_score"
    ? "Skor total"
    : k === "lbi"
      ? "LBI (<2027) / LIP (2027+)"
      : k.toUpperCase();
const fields = ["total_score", ...scoreKeys];
const exporting=ref(false),exportError=ref('')
onMounted(()=>{read();store.fetchOverview()})
const changes=computed(()=>scoreKeys.flatMap(k=>{
 const scores=values(k)
 return scores.length<2?[]:[{k,delta:scores[0]-scores.at(-1)}]
}))
async function excel(){
 exporting.value=true;exportError.value=''
 try{
  const file=await store.request('/export',{method:'POST',body:compare.value.map(r=>r.recap_id),responseType:'blob'})
  savePlanningFile(file,'rekap-tryout.xlsx')
 }catch{exportError.value='Excel belum terunduh. Periksa koneksi dan pilih maksimal 5.000 rekap.'}
 finally{exporting.value=false}
}
function download() {
  const lines = [
    [
      "Tanggal",
      "Platform",
      "Tryout",
      "Skor total",
      "PU",
      "PPU",
      "PBM",
      "PK",
      "LBI",
      "LIP",
      "LBE",
      "PM",
      "Benar",
      "Salah",
      "Kosong",
      "Peringkat",
      "Peserta",
      "Menit",
      "Catatan",
    ],
  ];
  for (const x of compare.value) {
    const legacy = scoreLabel("lbi", x.recap_at) === "LBI";
    lines.push([
      x.recap_at.slice(0, 10),
      x.platform,
      x.tryout_name,
      x.total_score,
      x.pu,
      x.ppu,
      x.pbm,
      x.pk,
      legacy ? x.lbi : null,
      legacy ? null : x.lbi,
      x.lbe,
      x.pm,
      ...["correct", "wrong", "blank", "rank", "participants", "minutes"].map(
        (k) => x.evaluation?.[k],
      ),
      x.notes,
    ]);
  }
  const csv = lines
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^([\s]*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  savePlanningFile(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
    "rekap-tryout.csv",
  );
}
</script>
<template>
  <div class="comparison mb-5 space-y-4">
    <p v-if="error" role="alert">{{error}} <button @click="read">Coba lagi</button></p>
    <MatriqLoader v-else-if="loading" label="Memuat riwayat"/>
    <template v-else>
      <div class="learning-card grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label>Cari rekap<input type="search" v-model.trim="query" /></label>
        <label
          >Platform<select v-app-select v-model="platform">
            <option value="">Semua platform</option>
            <option
              v-for="x in [
                ...new Set(all.map((x) => x.platform).filter(Boolean)),
              ]"
              :key="x"
            >
              {{ x }}
            </option>
          </select></label
        >
        <label
          >Skor<select v-app-select v-model="key">
            <option v-for="k in fields" :key="k" :value="k">
              {{ title(k) }}
            </option>
          </select></label
        >
        <label>Dari<AppDateField v-model="from" /></label
        ><label>Sampai<AppDateField v-model="to" /></label>
        <label
          >Urutan<select v-app-select v-model="sort">
            <option value="new">Terbaru</option>
            <option value="old">Terlama</option>
            <option value="high">Skor tertinggi</option>
          </select></label
        >
      </div>
      <p v-if="mixed" class="bg-amber-100 p-3 rounded-lg">
        Metode penilaian antarplatform bisa berbeda. Pilih satu platform untuk
        melihat tren yang lebih sebanding.
      </p>
      <p>
        {{ compare.length }} rekap dibandingkan. Centang baris untuk membatasi
        perbandingan dan ekspor.
      </p>
      <template v-if="stats">
        <section class="learning-card space-y-3"><h2>Perkembangan skor</h2>
        <div class="flex flex-wrap gap-x-5"><span v-for="x in changes" :key="x.k">{{title(x.k)}} <strong>{{x.delta>0?'+':''}}{{fmt(x.delta)}}</strong></span></div>
        <p>
          <strong>{{ title(key) }}</strong> · Terbaru {{ fmt(stats.latest) }} ·
          Terbaik {{ fmt(stats.best) }} · Rata-rata {{ fmt(stats.mean) }} ·
          Perubahan sejak awal {{ fmt(stats.delta) }}
        </p>
        <p v-if="stats.sd != null">
          Simpangan baku {{ fmt(stats.sd) }}. Nilai yang lebih kecil berarti
          skor lebih konsisten.
        </p>
        <p v-if="key === 'total_score' && store.target?.target_score != null">
          Selisih skor terakhir terhadap target
          {{ fmt(stats.latest - store.target.target_score) }}
        </p>
        <div class="overflow-x-auto">
          <div class="flex gap-3 items-end" aria-label="Rata-rata bulanan">
            <button
              v-for="x in timeline"
              :key="x.month"
              class="w-20 shrink-0"
              :data-tip="'Filter ' + x.month"
              @click="
                from = x.month + '-01';
                to = new Date(
                  Date.UTC(
                    Number(x.month.slice(0, 4)),
                    Number(x.month.slice(5)),
                    0,
                  ),
                )
                  .toISOString()
                  .slice(0, 10);
              "
            >
              {{ fmt(x.score)
              }}<span
                class="block rounded-t border-2 border-blue-950 bg-blue-600"
                :style="{ height: Math.max(2, x.score / 8) + 'px' }"
              />{{ x.month }}
            </button>
          </div>
        </div>
        </section>
      </template>
      <p v-else>Belum ada skor untuk pilihan ini.</p>
      <template
        v-if="
          !mixed && ranked.length > 1 && ranked[0].avg !== ranked.at(-1).avg
        "
      >
        <p>
          Rata-rata tertinggi di {{ title(ranked.at(-1).k) }} dan terendah di
          {{ title(ranked[0].k) }}. Bandingkan lagi setelah tryout berikutnya.
        </p>
        <nav>
          <NuxtLink
            :to="
              '/practice/configure/' +
              activeCode(ranked[0].k) +
              '?mode=adaptive'
            "
            >Latihan Adaptif</NuxtLink
          ><NuxtLink :to="'/quiz?subject=' + activeCode(ranked[0].k)"
            >Quiz Kilat</NuxtLink
          ><NuxtLink
            :to="'/practice/notebook?subject=' + activeCode(ranked[0].k)"
            >Buku Kesalahan</NuxtLink
          ><NuxtLink :to="'/study-plan?review=' + activeCode(ranked[0].k)"
            >Jadwalkan pengulangan</NuxtLink
          >
        </nav>
      </template>
      <p v-else>
        Rekomendasi perlu dua subtes dengan perbedaan rata-rata dan
        masing-masing minimal {{ minimum }} skor dari satu platform.
      </p>
      <h2>Pratinjau rekap</h2>
      <div class="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Tryout</th>
              <th v-for="k in fields" :key="k">
                {{ k === "lbi" ? "Literasi" : title(k) }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="r in rows.slice(page * 15, page * 15 + 15)"
              :key="r.recap_id"
            >
              <td>
                <label
                  ><input
                    type="checkbox"
                    v-model="selected"
                    :value="r.recap_id"
                  />
                  {{ r.tryout_name }} · {{ r.platform }} ·
                  {{ r.recap_at.slice(0, 10) }}</label
                >
              </td>
              <td v-for="k in fields" :key="k">
                {{ k === "lbi" ? scoreLabel(k, r.recap_at) + " " : ""
                }}{{ r[k] ?? "—" }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav>
        <button :disabled="!page" @click="page--">Sebelumnya</button
        ><button :disabled="(page + 1) * 15 >= rows.length" @click="page++">
          Selanjutnya</button
        ><button @click="selected = []">Hapus pilihan</button
        ><button
          class="learning-action"
          :disabled="!compare.length"
          @click="download"
        >
          Ekspor CSV
        </button>
        <button class="learning-action" :disabled="!compare.length||exporting" @click="excel"><MatriqLoader v-if="exporting" size="small" label="Menyiapkan Excel"/><template v-else>Ekspor Excel</template></button>
      </nav>
      <p v-if="exportError" role="alert">{{exportError}}</p>
    </template>
  </div>
</template>
<style scoped>
.comparison {
  font-size: 14px;
}
select,
input:not([type="checkbox"]) {
  display: block;
  min-width: 0;
  width: 100%;
  padding: 9px;
  border: 1px solid #95aac4;
  border-radius: 10px;
  background: white;
}
button,
a,
label {
  font-weight: 700;
}
button,
a {
  min-height: 44px;
}
button:not(.learning-action),
a {
  color: #174899;
}
nav {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}
td,
th {
  padding: 10px;
  border-bottom: 1px solid #dce5ef;
  text-align: left;
  white-space: nowrap;
}
button:disabled {
  opacity: 0.45;
}
</style>
