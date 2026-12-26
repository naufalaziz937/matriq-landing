<script setup>
import { useStudentPage } from "~/composables/useStudentPage";
import { useProfileStore } from "~/stores/api/profile";
import { usePlanning } from "~/composables/usePlanning";
import { checkChoices } from "~/utils/selection.mjs";
import { selectionYear } from "~/utils/curriculum";
import { Star, ArrowUp, ArrowDown, GripVertical, X } from "lucide-vue-next";
import PageHero from "~/components/learning/PageHero.vue";
const { authorize } = useStudentPage("tryout-recap");
const { call, error, busy } = usePlanning(),
  profile = useProfileStore();
const init = ref(),
  page = ref(0),
  rows = ref([]),
  total = ref(0),
  revision = ref(0),
  notice = ref(""),
  favoritesOnly = ref(false);
const filters = reactive({
  search: "",
  province: "",
  campus: "",
  snbt: false,
  level: "",
  field: "",
  accreditation: "",
  min: "",
  max: "",
  seats: "",
});
const plan = ref({
  favorites: [],
  campuses: [],
  scenarios: [],
  interest: "",
  career: "",
  location: "",
  level: "",
});
const name = ref("Pilihan utama"),
  score = ref(""),
  year = ref(selectionYear),
  chosen = ref([]),
  drag = ref(null);
const campuses = computed(() => init.value?.campuses || []);
const regions = computed(() => [
  ...new Map(
    campuses.value.filter((c) => c.region).map((c) => [c.region, c.province]),
  ).entries(),
]);
const rule = computed(() => init.value?.rules?.[year.value]);
const problem = computed(() => checkChoices(rule.value, chosen.value));
const fields = {
  campus: "Kampus",
  program: "Prodi",
  city: "Kota",
  campus_code: "Kode kampus",
  campus_accreditation: "Akreditasi kampus",
  level: "Jenjang",
  field: "Bidang",
  year: "Tahun data",
  seats: "Daya tampung",
  applicants: "Peminat",
  ratio: "Peminat per kursi",
  accreditation: "Akreditasi",
  cost: "Biaya",
  description: "Tentang prodi",
  skills: "Kompetensi",
  career: "Prospek karier",
  seats_2024: "Daya tampung 2024",
  applicants_2023: "Peminat 2023",
};
const missing = "Belum tersedia";
const flat = (x) => ({
  ...x,
  ...x.info,
  level: x.info.level || "",
  officialLevel: x.info.level,
});
const warning = ref("");
const order = computed(() =>
  chosen.value
    .filter((x) => x.ratio != null && x.year === year.value)
    .map((x) => x.ratio),
);
function trend(x, k) {
  return x.previous?.[k] != null && x[k] != null
    ? Number(x[k]) - Number(x.previous[k])
    : null;
}
function strategy(x) {
  const notes = [];
  if (
    order.value.length > 1 &&
    x.year === year.value &&
    x.ratio != null &&
    Math.min(...order.value) !== Math.max(...order.value)
  )
    notes.push(
      x.ratio === Math.max(...order.value)
        ? "Persaingan tertinggi dalam pilihanmu"
        : x.ratio === Math.min(...order.value)
          ? "Persaingan lebih rendah dalam pilihanmu"
          : "Persaingan sedang dalam pilihanmu",
    );
  for (const [k, label] of [
    ["applicants", "Peminat"],
    ["seats", "Kursi"],
  ]) {
    const d = trend(x, k);
    if (d !== null)
      notes.push(
        label + " " + (d > 0 ? "+" : "") + d + " sejak " + x.previous.year,
      );
  }
  for (const [k, label, value] of [
    ["interest", "Minat", [x.program, x.field, x.skills].join(" ")],
    ["career", "Karier", x.career],
    ["location", "Lokasi", x.city],
    ["level", "Jenjang", x.level],
  ])
    if (plan.value[k] && value)
      notes.push(
        label +
          (value.toLowerCase().includes(plan.value[k].toLowerCase())
            ? " sesuai"
            : " perlu dicek"),
      );
  return notes.join(" · ") || "Belum cukup data untuk membandingkan.";
}
const pageNumber=computed({get:()=>page.value+1,set:v=>page.value=v-1})
const flag=[false,v=>v==='true']
const amount=['',v=>/^\d{1,8}(?:[.]\d{1,3})?$/.test(v)?v:'']
let pendingRoute=false
watch(busy,value=>{
  if(!value&&pendingRoute){pendingRoute=false;search(page.value)}
})
useBoundFilters({
  search:[listText,toRef(filters,'search')],province:[listText,toRef(filters,'province')],
  campus:[listId,toRef(filters,'campus')],level:[listText,toRef(filters,'level')],
  field:[listText,toRef(filters,'field')],accreditation:[listText,toRef(filters,'accreditation')],
  min:[amount,toRef(filters,'min')],max:[amount,toRef(filters,'max')],seats:[amount,toRef(filters,'seats')],
  snbt:[flag,toRef(filters,'snbt')],favorites:[flag,favoritesOnly],page:[listNumber(),pageNumber]
},key=>{
  if(key!=='route'||!init.value)return
  if(busy.value)pendingRoute=true
  else search(page.value)
},{before:key=>{if(key==='province')filters.campus=''}})
async function search(n = 0) {
  const initialPage=page.value
  if (favoritesOnly.value && !plan.value.favorites.length) {
    rows.value = [];
    total.value = 0;
    return;
  }
  const d = await call("search", {
    ...filters,
    year: year.value,
    page: n,
    ids: favoritesOnly.value ? plan.value.favorites : [],
  });
  if (d&&page.value===initialPage) {
    page.value = n;
    rows.value = d.rows.map(flat);
    total.value = d.total;
  }
}
async function persist(next) {
  const rev = await call("save", { revision: revision.value, plan: next });
  if (rev) {
    plan.value = next;
    revision.value = rev;
    notice.value = "Perubahan tersimpan.";
    return true;
  }
}
async function toggle(k, id) {
  const arr = plan.value[k];
  const values = arr.includes(id) ? arr.filter((i) => i !== id) : [...arr, id];
  if ((await persist({ ...plan.value, [k]: values })) && favoritesOnly.value)
    await search();
}
function move(i, j) {
  if (i == null || i === j || j < 0 || j >= chosen.value.length) return;
  chosen.value.splice(j, 0, ...chosen.value.splice(i, 1));
  drag.value = null;
}
async function restore(s) {
  const result = await call("search", { ids: s.codes, year: s.year });
  if (!result) return;
  year.value = s.year;
  name.value = s.name;
  chosen.value = s.codes
    .map((id, i) => {
      const x = result.rows.find((x) => x.code === id);
      return x
        ? { ...flat(x), level: x.info.level || s.levels?.[i] || "" }
        : null;
    })
    .filter(Boolean);
  warning.value =
    chosen.value.length === s.codes.length
      ? ""
      : "Ada prodi yang sudah tidak aktif.";
  await search(page.value);
}
async function saveScenario() {
  if (!name.value.trim() || !chosen.value.length) return;
  const scenarios = [...plan.value.scenarios];
  const item = {
    name: name.value.trim(),
    year: year.value,
    codes: chosen.value.map((x) => x.code),
    levels: chosen.value.map((x) => x.level),
    names: chosen.value.map((x) => x.program + " · " + x.campus),
  };
  if (scenarios.some((s) => s.name === item.name)) {
    warning.value =
      "Nama sudah dipakai. Beri nama lain untuk menyimpan alternatif.";
    return;
  }
  if (await persist({ ...plan.value, scenarios: [...scenarios, item] })) {
    name.value = "";
    warning.value = "";
  }
}
async function target() {
  if (problem.value) return;
  const ok = await profile
    .updateTarget({
      pilihan: chosen.value.map((x) => x.code),
      target_score: score.value === "" ? null : score.value,
    })
    .catch(() => null);
  if (ok) notice.value = "Target profil diperbarui sesuai urutan pilihanmu.";
  else warning.value = profile.error || "Target belum disimpan.";
}
onMounted(async () => {
  if (!(await authorize())) return;
  const d = await call("init");
  if (!d) return;
  init.value = d;
  if (d.plan) {
    Object.assign(plan.value, d.plan.data);
    revision.value = d.plan.revision;
  }
  score.value = d.target?.score ?? "";
  const ids = (d.target?.choices || []).map((x) =>
    String(x.prodi_code || x.kode_snbt || x),
  );
  if (ids.length)
    await restore({ codes: ids, year: year.value, name: name.value });
  else await search(page.value);
});
</script>
<template>
  <div class="learning-page planning space-y-5">
    <NuxtLink to="/tryout-recap">← Rekap Tryout</NuxtLink>
    <PageHero
      title="Pilihan jurusan"
      mascot="belajar"
      description="Bandingkan prodi dan susun urutan sesuai minatmu. Pilihan di sini tidak dikirim ke SNPMB."
    />
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="init">
      <section class="learning-card space-y-3">
        <form @submit.prevent="search()" class="filters">
          <label>Jalur seleksi<select v-app-select v-model="filters.snbt">
            <option :value="false">Semua prodi</option>
            <option :value="true">Peserta SNBT {{ year }}</option>
          </select></label>
          <label
            >Cari prodi atau kampus<input
              v-model.trim="filters.search"
              type="search"
          /></label>
          <label
            >Provinsi<select v-app-select
              v-model="filters.province"
              @change="filters.campus = ''"
            >
              <option value="">Semua provinsi</option>
              <option v-for="[id, n] in regions" :key="id" :value="id">
                {{ n }}
              </option>
            </select></label
          >
          <label
            >Kampus<select v-app-select v-model="filters.campus">
              <option value="">Semua kampus</option>
              <option
                v-for="c in campuses.filter(
                  (x) => !filters.province || filters.province === x.region,
                )"
                :key="c.id"
                :value="String(c.id)"
              >
                {{ plan.campuses.includes(c.id) ? "★ " : "" }}{{ c.name }}
              </option>
            </select></label
          >
          <label
            >Jenjang<select v-app-select v-model="filters.level">
              <option value="">Semua jenjang</option>
              <option>S1</option>
              <option>D4</option>
              <option>D3</option>
              <option v-for="l in ['D1','D2','S2','S3','Profesi']" :key="l">{{ l }}</option>
            </select></label
          >
          <label
            v-for="(label, k) in {
              field: 'Bidang',
              accreditation: 'Akreditasi',
              seats: 'Minimum kursi',
              min: 'Min. peminat/kursi',
              max: 'Maks. peminat/kursi',
            }"
            :key="k"
            >{{ label
            }}<input
              v-model.trim="filters[k]"
              :type="['field', 'accreditation'].includes(k) ? 'text' : 'number'"
              min="0"
          /></label>
          <button
            class="learning-action"
            :disabled="busy"
            @click="favoritesOnly = false"
          >
            Cari prodi
          </button>
          <button
            type="button"
            :disabled="busy"
            @click="
              favoritesOnly = !favoritesOnly;
              search();
            "
          >
            {{
              favoritesOnly
                ? "Semua prodi"
                : "Favorit (" + plan.favorites.length + ")"
            }}
          </button>
        </form>
        <p>
          {{ total }} prodi · Data awal Matriq memuat kursi 2024 dan peminat
          2023. Rasio hanya dihitung untuk tahun yang sama.
        </p>
        <p v-if="notice" role="status">{{ notice }}</p>
        <article
          v-for="x in rows"
          :key="x.code"
          class="flex flex-wrap items-center justify-between gap-2 border-t py-3"
        >
          <details class="min-w-0 flex-1 basis-64">
            <summary>
              <strong>{{ x.program }}</strong> ·
              {{ x.level || "Jenjang belum tersedia" }}<br />{{ x.campus }} ·
              {{ x.city }} · SNBT {{ year }} {{ x.eligible ? "tersedia" : x.year === year && x.snbt === "0" ? "tidak tersedia" : "belum terverifikasi" }}
            </summary>
            <img
              v-if="x.logo"
              :src="x.logo"
              class="my-3 size-14 object-contain"
              alt=""
              loading="lazy"
              referrerpolicy="no-referrer"
            />
            <dl>
              <template v-for="(label, k) in fields" :key="k"
                ><dt>{{ label }}</dt>
                <dd>{{ x[k] ?? missing }}</dd></template
              >
            </dl>
            <a v-if="x.source" :href="x.source" target="_blank" rel="noopener"
              >Sumber {{ x.year }}</a
            >
            <a v-if="x.website" :href="x.website" target="_blank" rel="noopener"
              >Situs resmi</a
            >
            <button :disabled="busy" @click="toggle('campuses', x.campus_id)">
              {{
                plan.campuses.includes(x.campus_id)
                  ? "Hapus kampus dari favorit"
                  : "Favoritkan kampus"
              }}
            </button>
          </details>
          <button
            :aria-label="'Favorit ' + x.program"
            :aria-pressed="plan.favorites.includes(x.code)"
            :disabled="busy"
            @click="toggle('favorites', x.code)"
          >
            <Star
              :fill="plan.favorites.includes(x.code) ? '#ffcc36' : 'none'"
            />
          </button>
          <button
            :disabled="
              chosen.length >= 4 || chosen.some((c) => c.code === x.code)
            "
            @click="chosen.push({ ...x })"
          >
            + Bandingkan
          </button>
        </article>
        <nav>
          <button :disabled="!page || busy" @click="search(page - 1)">
            Sebelumnya</button
          ><span>{{ page + 1 }}</span
          ><button
            :disabled="(page + 1) * 24 >= total || busy"
            @click="search(page + 1)"
          >
            Selanjutnya</button
          ><a href="#pilihan">Lihat pilihan ({{ chosen.length }})</a>
        </nav>
      </section>
      <section id="pilihan" class="learning-card space-y-3 scroll-mt-24">
        <h2>Simulasi SNBT</h2>
        <label
          >Tahun seleksi<select v-app-select
            v-model.number="year"
            @change="
              chosen = [];
              search();
            "
          >
            <option v-for="(_, y) in init.rules" :key="y">{{ y }}</option>
          </select></label
        >
        <a v-if="rule" :href="rule.source" target="_blank" rel="noopener"
          >Aturan SNBT {{ year }}</a
        >
        <p>
          Kamu bisa membandingkan semua prodi. Untuk menyimpan simulasi, pilih peserta SNBT yang sudah terverifikasi pada tahun seleksi.
        </p>
        <details>
          <summary>Preferensi pribadi</summary>
          <div class="filters">
            <label
              v-for="(label, k) in {
                interest: 'Minat',
                career: 'Karier',
                location: 'Kota',
                level: 'Jenjang',
              }"
              :key="k"
              >{{ label
              }}<input v-model.trim="plan[k]" maxlength="100" /></label
            ><button :disabled="busy" @click="persist(plan)">
              Simpan preferensi
            </button>
          </div>
        </details>
        <article
          v-for="(x, i) in chosen"
          :key="x.code"
          draggable="true"
          @dragstart="drag = i"
          @dragend="drag = null"
          @dragover.prevent
          @drop.prevent="move(drag, i)"
          class="border-t py-2"
        >
          <strong>{{ i + 1 }}. {{ x.program }}</strong> · {{ x.campus }}
          <nav>
            <GripVertical /><span>{{ x.level || "Jenjang belum tersedia" }}</span
            ><button aria-label="Naik" :disabled="!i" @click="move(i, i - 1)">
              <ArrowUp /></button
            ><button
              aria-label="Turun"
              :disabled="i === chosen.length - 1"
              @click="move(i, i + 1)"
            >
              <ArrowDown /></button
            ><button aria-label="Keluarkan" @click="chosen.splice(i, 1)">
              <X />
            </button>
          </nav>
        </article>
        <p role="status" class="font-bold">
          {{
            problem || "Kombinasi sesuai aturan untuk jenjang yang tercantum."
          }}
        </p>
        <div v-if="chosen.length" class="overflow-x-auto" tabindex="0">
          <table>
            <thead>
              <tr>
                <th>Perbandingan</th>
                <th v-for="(x, i) in chosen" :key="x.code">
                  {{ i + 1 }}. {{ x.program }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(label, k) in fields" :key="k">
                <th>{{ label }}</th>
                <td v-for="x in chosen" :key="x.code">
                  {{ x[k] || x[k] === 0 ? x[k] : missing }}
                </td>
              </tr>
              <tr>
                <th>Sumber</th>
                <td v-for="x in chosen" :key="x.code">
                  <a
                    v-if="x.source"
                    :href="x.source"
                    target="_blank"
                    rel="noopener"
                    >Data {{ x.year }}</a
                  ><span v-else>Arsip Matriq</span>
                </td>
              </tr>
              <tr>
                <th>Pertimbangan</th>
                <td v-for="x in chosen" :key="x.code">{{ strategy(x) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Persaingan relatif hanya membandingkan peminat per kursi pada tahun
          seleksi yang sama. Angka ini tidak menentukan peluang lolos.
        </p>
        <div class="filters">
          <label>Nama skenario<input v-model="name" maxlength="60" /></label
          ><button
            :disabled="busy || !!problem || !name.trim()"
            @click="saveScenario"
          >
            Simpan skenario
          </button>
        </div>
        <div class="overflow-x-auto" v-if="plan.scenarios.length">
          <table>
            <tbody>
              <tr v-for="(s, i) in plan.scenarios" :key="i">
                <th>{{ s.name }} · {{ s.year }}</th>
                <td v-for="(n, j) in s.names" :key="j">{{ j + 1 }}. {{ n }}</td>
                <td>
                  <button :disabled="busy" @click="restore(s)">Buka</button
                  ><button
                    :disabled="busy"
                    @click="
                      persist({
                        ...plan,
                        scenarios: plan.scenarios.filter((_, j) => j !== i),
                      })
                    "
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <form @submit.prevent="target" class="filters">
          <label
            >Target skor pribadi<input
              v-model.number="score"
              type="number"
              min="0"
              max="1000" /></label
          ><button
            class="learning-action"
            :disabled="!!problem || profile.isSaving"
          >
            Jadikan target profil
          </button>
        </form>
        <p>
          Jika disimpan sebagai target, urutan dan skor ini menggantikan target
          profil sebelumnya.
        </p>
        <p v-if="warning || error" role="alert">{{ warning || error }}</p>
        <p v-else role="status">{{ notice }}</p>
      </section>
    </template>
  </div>
</template>
<style scoped>
.planning {
  font-size: 14px;
  overflow-wrap: anywhere;
}
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  align-items: end;
  gap: 12px;
}
input,
select {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 8px;
  border: 1px solid #91a8c9;
  border-radius: 10px;
  background: white;
  color: #172f51;
  font-weight: 500;
}
nav {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
nav select {
  width: auto;
}
label,
summary,
button,
a {
  font-weight: 700;
}
a,
button:not(.learning-action) {
  color: #1647a2;
}
button,
a {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  padding: 7px;
}
button:disabled {
  opacity: 0.45;
}
summary {
  cursor: pointer;
}
table {
  width: 100%;
  text-align: left;
}
td,
th {
  min-width: 150px;
  padding: 10px;
  vertical-align: top;
  border-bottom: 1px solid #ccdaef;
}
th {
  background: #f1f6ff;
}
dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 5px;
  margin-top: 14px;
}
dt {
  font-weight: 700;
}
</style>
