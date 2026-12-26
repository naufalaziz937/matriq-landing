<script setup>
import {describeAnswer} from '~/utils/response'
import { useStudentPage } from "~/composables/useStudentPage";
import { useLearning, learningSources } from "~/composables/useLearning";
import { BookOpen, ArrowLeft } from "lucide-vue-next";
const { authorize } = useStudentPage("practice");
const { busy, error, ask } = useLearning();
const route = useRoute();
const filter = reactive({
  source: route.query.source || "",
  subject: route.query.subject || "",
  topic: route.query.topic || "",
  filter: route.query.filter || "active",
  level: "",
  search: "",
});
const rows = ref([]),
  page = ref(0),
  summary = ref([]),
  saved = ref(""),
  loaded = ref(false);
const applied = ref({});
const total = computed(() => rows.value[0]?.total || 0);
const date = (d) =>
  d
    ? new Date(d).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      })
    : "—";
const query=useListQuery({subject:listSubject(),type:listChoice(Object.keys(learningSources)),group:listGroup,category:listText,status:listChoice(['active','due','late','mastered','history'],'active'),difficulty:listChoice(['1','2','3','4','5']),search:listText,page:listNumber()},
 ()=>({subject:filter.subject,type:filter.source,group:['SAINTEK','SOSHUM'].includes(filter.topic)?filter.topic:'',category:['SAINTEK','SOSHUM'].includes(filter.topic)?'':filter.topic,status:filter.filter,difficulty:filter.level,search:filter.search,page:page.value+1}),restore)
let queued=false,delay
function restore(s){
 Object.assign(filter,{subject:s.subject,source:s.type,topic:s.group||s.category,filter:s.status,level:s.difficulty,search:s.search})
 return load(s.page-1,true)
}
function schedule(){clearTimeout(delay);delay=setTimeout(()=>load(0,true),350)}
onUnmounted(()=>clearTimeout(delay))
async function load(n = 0,replace=false) {
  clearTimeout(delay)
  page.value=n
  query.write(replace)
  if(busy.value){queued=true;return}
  const selection = { ...filter };
  const data = await ask("book", { ...selection, page: n });
  if(queued){queued=false;return load(page.value,true)}
  if (data) {
    rows.value = data.rows;
    applied.value = selection;
    page.value = n;
    loaded.value = true;
    saved.value = "";
  }
}
async function save(row) {
  if (
    await ask("note", {
      item: row.item,
      note: row.note,
      understood: row.understood,
    })
  )
    saved.value = row.item;
}
const retry = (row) => ({
  path: "/practice/learn",
  query: {
    ...applied.value,
    mode:
      ["due", "late"].includes(applied.value.filter)
        ? "review"
        : "mistakes",
    item: row?.item || "",
  },
});
onMounted(async () => {
  if (!(await authorize())) return;
  const data = await ask("summary");
  summary.value = data?.topics || [];
  const incoming={...route.query}
  const state=query.init()
  if(incoming.topic||incoming.source||incoming.filter)Object.assign(state,query.decode({...incoming,type:incoming.source,category:incoming.topic,status:incoming.filter}))
  await restore(state)
});
</script>
<template>
  <div class="learning-page book space-y-4">
    <NuxtLink
      class="inline-flex gap-2 items-center font-bold"
      :to="route.query.source === 'quiz' ? '/quiz' : '/practice'"
      ><ArrowLeft :size="18" />Kembali</NuxtLink
    >
    <header>
      <h1><BookOpen /> Buku Kesalahan</h1>
      <NuxtLink
        v-if="total && ['active', 'due', 'late'].includes(applied.filter)"
        class="learning-action"
        :to="retry()"
        >Ulangi {{ Math.min(total, 100) }} soal</NuxtLink
      >
    </header>
    <form @change="e=>{if(e.target.tagName==='SELECT')load()}" class="learning-card filters" @submit.prevent="load()">
      <input
        aria-label="Cari soal"
        type="search"
        v-model.trim="filter.search" @input="schedule"
        placeholder="Cari soal atau catatan"
      />
      <select v-app-select aria-label="Sumber" v-model="filter.source">
        <option value="">Semua sumber</option>
        <option v-for="(name, k) in learningSources" :key="k" :value="k">
          {{ name }}
        </option>
      </select>
      <select v-app-select
        aria-label="Subtes"
        v-model="filter.subject"
        @change="filter.topic = ''"
      >
        <option value="">Semua subtes</option>
        <option
          v-for="s in [...new Set(summary.map((t) => t.subject))]"
          :key="s"
        >
          {{ s }}
        </option>
      </select>
      <select v-app-select aria-label="Materi" v-model="filter.topic">
        <template v-if="filter.subject==='LIP'">
          <option value="SAINTEK">Saintek</option><option value="SOSHUM">Soshum</option>
        </template>
        <option value="">Semua materi</option>
        <option
          v-for="s in [
            ...new Set(
              summary
                .filter((t) => !filter.subject || filter.subject === t.subject)
                .map((t) => t.topic),
            ),
          ]"
          :key="s"
        >
          {{ s }}
        </option>
      </select>
      <select v-app-select aria-label="Level" v-model="filter.level">
        <option value="">Semua level</option>
        <option v-for="n in 5" :key="n" :value="String(n)">
          Level {{ n }}
        </option>
      </select>
      <select v-app-select aria-label="Status" v-model="filter.filter">
        <option value="active">Kesalahan aktif</option>
        <option value="due">Jatuh tempo</option>
        <option value="late">Terlambat</option>
        <option value="mastered">Dikuasai</option>
        <option value="history">Semua kesalahan</option>
      </select>
      <button class="learning-action" :disabled="busy">Terapkan filter</button>
    </form>
    <p v-if="error" role="alert">{{ error }}</p>
    <MatriqLoader v-else-if="busy" label="Memuat buku kesalahan" />
    <p v-else-if="loaded && !rows.length" class="learning-card">
      Tidak ada soal untuk pilihan ini. Coba ubah filter atau lanjutkan latihan.
    </p>
    <p v-if="total">
      {{ total }} soal · Latihan ulang maksimal 100 soal per sesi. Tiga
      keberhasilan berselang menandai soal sebagai dikuasai.
    </p>
    <details v-for="r in rows" :key="r.item" class="learning-card">
      <summary>
        <small
          >{{ r.subject }} · {{ r.topic }} · Level {{ r.level }} ·
          {{ r.mistakes }} salah ·
          {{ r.streak >= 3 ? "Dikuasai" : "Perlu diulang" }}</small
        >{{ r.card.question }}
      </summary>
      <div class="space-y-3 mt-3">
        <p>
          {{ r.sources.map((s) => learningSources[s]).join(" · ") }} · Terakhir
          salah {{ date(r.last_wrong) }} · Review {{ date(r.due) }}
        </p>
        <img
          v-if="r.card.question_image_url"
          :src="r.card.question_image_url"
          alt="Gambar soal"
        />
        <p v-for="(o, i) in r.card.options" :key="i">
          {{ o.key ? o.key + ". " + o.text : o }}
        </p>
        <p v-if="r.mistakes" class="text-red-800">
          Jawaban terakhir yang salah · {{ r.last_input || "—" }}
        </p>
        <p>
          <strong>Kunci · {{ describeAnswer(r.card,r.card.correct_answer) }}</strong>
        </p>
        <p>{{ r.card.explanation }}</p>
        <img
          v-if="r.card.explanation_image_url"
          :src="r.card.explanation_image_url"
          alt="Pembahasan"
        />
        <details>
          <summary>Riwayat terbaru</summary>
          <p v-for="(e, i) in r.history" :key="i">
            {{ date(e.at_time) }} · {{ learningSources[e.source] }} ·
            {{ e.correct ? "Benar" : "Salah" }} · {{ e.answer }}
          </p>
        </details>
        <template v-if="r.mistakes"
          ><label
            >Catatan pribadi<textarea
              v-model="r.note"
              maxlength="1500"
              @input="saved = ''"
            />
          </label>
          <label
            ><input
              type="checkbox"
              v-model="r.understood"
              @change="saved = ''"
            />
            Saya sudah paham (tidak mengubah penguasaan)</label
          >
          <footer>
            <button
              class="learning-action learning-action--quiet"
              :disabled="busy"
              @click="save(r)"
            >
              {{ saved === r.item ? "Tersimpan" : "Simpan catatan" }}</button
            ><NuxtLink :to="retry(r)" class="learning-action"
              >Ulangi soal</NuxtLink
            >
          </footer></template
        >
      </div>
    </details>
    <footer v-if="total > 12">
      <button
        class="learning-action"
        :disabled="!page || busy"
        @click="load(page - 1)"
      >
        Sebelumnya</button
      >{{ page + 1 }} / {{ Math.ceil(total / 12)
      }}<button
        class="learning-action"
        :disabled="(page + 1) * 12 >= total || busy"
        @click="load(page + 1)"
      >
        Berikutnya
      </button>
    </footer>
  </div>
</template>
<style scoped>
.book {
  max-width: 1050px;
  margin: auto;
  overflow-wrap: anywhere;
  color: var(--learn-ink);
}
header,
h1,
footer {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
header {
  justify-content: space-between;
}
h1 {
  font-size: 24px;
  color: var(--negative, #aa1e36);
  font-weight: 900;
}
.filters {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
}
.filters input,
select,
textarea {
  background: white;
  width: 100%;
  min-height: 44px;
  border: 1px solid #819bc9;
  border-radius: 10px;
  padding: 8px;
  font-size: 14px;
  min-width: 0;
}
summary {
  cursor: pointer;
  font-weight: 800;
  white-space: pre-line;
}
small {
  display: block;
  color: var(--negative, #ad1837);
  margin-bottom: 6px;
}
p {
  font-size: 14px;
  white-space: pre-line;
}
img {
  max-height: 300px;
}
</style>
