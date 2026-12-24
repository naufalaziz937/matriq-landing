<script setup>
import { Download, Upload, CheckCircle2 } from "lucide-vue-next";
import ImportQuestionsModal from "~/components/question-bank/ImportQuestionsModal.vue";

const props = defineProps({ api: Function, nodes: Array, filters: Object });
const emit = defineEmits(["close", "imported"]);
const subjects = computed(() => props.nodes.filter((n) => !n.parent));
const category = ref(props.filters.category || subjects.value[0]?.id);
const topic = ref(props.filters.topic || 0);
const scope = ref("all");
const pending = ref("");
const exportError = ref("");
const issue = ref("");
const preview = shallowRef(null);
const result = shallowRef(null);
const summary = computed(() => result.value || preview.value);
const counts = computed(() => {
  const totals = {};
  for (const p of summary.value?.packs ?? [])
    totals[p.subject] = (totals[p.subject] || 0) + p.spec.cards.length;
  return totals;
});
const total = computed(() =>
  Object.values(counts.value).reduce((a, b) => a + b, 0),
);
const feedback = ref(null);
let encoded = "";
function reset() {
  preview.value = null;
  result.value = null;
  issue.value = "";
  exportError.value = "";
  encoded = "";
}
function save(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
async function download(template) {
  if (pending.value) return;
  pending.value = template ? "Menyiapkan template…" : "Menyiapkan ekspor…";
  exportError.value = "";
  try {
    const params =
      scope.value === "filters"
        ? { ...props.filters }
        : { category: category.value, topic: topic.value };
    const data = await props.api(
      "xlsx",
      template ? { scope: "template" } : { scope: scope.value, ...params },
    );
    save(
      new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      template ? "matriq_template_quiz.xlsx" : "matriq_quiz.xlsx",
    );
  } catch (e) {
    exportError.value =
      e.data?.message || "Unduhan gagal. Periksa koneksi lalu coba lagi.";
  } finally {
    pending.value = "";
  }
}
async function processFile(file) {
  if (!file || pending.value || result.value) return;
  const confirm = !!preview.value;
  pending.value = confirm
    ? "Menyimpan draf…"
    : "Memeriksa worksheet dan jawaban…";
  issue.value = "";
  try {
    if (!confirm) {
      encoded = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      preview.value = await props.api("inspect_xlsx", { file: encoded });
    } else {
      result.value = await props.api("import_xlsx", { file: encoded });
      preview.value = null;
      encoded = "";
      if (result.value.packs.length) emit("imported");
    }
  } catch (e) {
    issue.value =
      e.data?.message ||
      (confirm
        ? "Penyimpanan belum terkonfirmasi. Periksa koneksi dan coba lagi."
        : "File belum bisa diperiksa. Periksa koneksi dan coba lagi.");
  } finally {
    pending.value = "";
    await nextTick();
    feedback.value?.focus({ preventScroll: true });
    feedback.value?.scrollIntoView({ block: "nearest" });
  }
}
function report(file) {
  save(
    new Blob([file.name, "\r\n", issue.value], {
      type: "text/plain;charset=utf-8",
    }),
    "laporan-impor-kuis.txt",
  );
}
</script>
<template>
  <Teleport to="body">
    <ImportQuestionsModal
      heading="Impor dan ekspor quiz"
      hint="Excel (.xlsx) · 7 subtes · Maksimal 60 soal per paket"
      :limit-bytes="1400000"
      :locked="!!pending"
      :reviewing="!!preview"
      :finished="!!result"
      @clear="reset"
      @close="emit('close')"
    >
      <template #downloads>
        <div v-if="!summary" class="space-y-4">
          <div
            class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-soft-blue bg-surface-container-low px-4 py-3"
          >
            <div class="min-w-0 flex-1 basis-48">
              <p class="font-label-sm text-label-sm text-on-surface">
                Template Excel
              </p>
              <p class="mt-1 text-xs text-slate-600">
                Isi lembar subtes yang diperlukan, lalu unggah file di sini.
              </p>
            </div>
            <BankAction :disabled="!!pending" @click="download(true)"
              ><Download class="size-4" />Unduh Template</BankAction
            >
          </div>
          <fieldset
            :disabled="!!pending"
            class="quiz-download grid min-w-0 gap-3"
          >
            <div class="flex flex-wrap items-end gap-2">
              <label class="flex-1 basis-52"
                >Ekspor data quiz
                <select v-app-select v-model="scope" @change="exportError = ''">
                  <option value="all">Semua quiz di luar arsip</option>
                  <option value="subject">Berdasarkan subtes</option>
                  <option value="topic">Berdasarkan kategori</option>
                  <option value="filters">Filter aktif di semua halaman</option>
                </select>
              </label>
              <BankAction
                :disabled="!!pending || (scope === 'topic' && !topic)"
                @click="download(false)"
                ><Download class="size-4" />Ekspor XLSX</BankAction
              >
            </div>
            <label v-if="scope === 'subject' || scope === 'topic'"
              >Subtes<select v-app-select
                v-model="category"
                @change="
                  topic = 0;
                  exportError = '';
                "
              >
                <option v-for="s in subjects" :key="s.id" :value="s.id">
                  {{ s.name }}
                </option>
              </select></label
            >
            <label v-if="scope === 'topic'"
              >Kategori<select v-app-select v-model="topic" @change="exportError = ''">
                <option :value="0" disabled>Pilih kategori</option>
                <option
                  v-for="t in nodes.filter((n) => n.parent === category)"
                  :key="t.id"
                  :value="t.id"
                >
                  {{ t.name }}
                </option>
              </select></label
            >
            <p v-if="exportError" role="alert" class="text-sm text-rose-800">
              {{ exportError }}
            </p>
          </fieldset>
        </div>
      </template>
      <template #review="{ file }">
        <div v-if="pending" role="status" class="text-sm text-blue-900">
          {{ pending
          }}<progress :aria-label="pending" class="block mt-2 w-full h-2" />
        </div>
        <section
          v-if="issue || summary"
          ref="feedback"
          tabindex="-1"
          class="space-y-3 text-sm text-slate-800 [overflow-wrap:anywhere]"
        >
          <div
            v-if="issue"
            role="alert"
            class="space-y-2 rounded-2xl bg-rose-50 p-4 text-rose-900"
          >
            <ul class="space-y-2">
              <li v-for="(line, index) in issue.split('\n')" :key="index">
                {{ line }}
              </li>
            </ul>
            <button class="min-h-11 font-bold underline" @click="report(file)">
              Unduh laporan kesalahan
            </button>
          </div>
          <template v-if="summary">
            <div role="status" class="space-y-2">
              <h3 class="flex items-center gap-2 font-bold text-base">
                <CheckCircle2 v-if="result" class="size-5 text-emerald-700" />
                {{
                  result
                    ? result.packs.length + " draf tersimpan"
                    : total
                      ? "Pratinjau " + total + " soal"
                      : "Tidak ada soal baru"
                }}
              </h3>
              <p v-if="result">
                {{ file?.name }} · {{ total }} soal. Tinjau draf di katalog
                sebelum menerbitkannya atau mengirimnya untuk moderasi.
              </p>
              <div class="flex flex-wrap gap-x-5 gap-y-1">
                <span v-for="(n, code) in counts" :key="code"
                  >{{ code }} · {{ n }} soal</span
                >
              </div>
              <p v-if="summary.skipped">
                {{ summary.skipped }} soal yang sudah ada dilewati.
              </p>
            </div>
            <template v-if="preview">
              <details
                v-for="p in preview.packs"
                :key="JSON.stringify([p.topic, p.package])"
                class="border-t border-soft-blue"
              >
                <summary class="cursor-pointer py-3 font-bold">
                  {{ p.subject }} ·
                  {{ nodes.find((n) => n.id === p.topic)?.name }} ·
                  {{ p.spec.title }} ({{ p.spec.cards.length }})
                </summary>
                <article
                  v-for="c in p.spec.cards"
                  :key="c.source_id"
                  class="space-y-1 border-t py-3"
                >
                  <p class="text-xs text-slate-600">
                    {{ c.source_id }} · {{ c.type }} · Tingkat
                    {{ c.difficulty }}
                  </p>
                  <strong class="whitespace-pre-line">{{ c.q }}</strong>
                  <p v-if="c.options.length">{{ c.options.join(" · ") }}</p>
                  <p>Kunci {{ c.key }}</p>
                  <p>{{ c.why }}</p>
                </article>
              </details>
            </template>
          </template>
        </section>
      </template>
      <template #actions="{ file, reset: clear }">
        <button
          class="rounded-2xl border border-outline-variant px-4 py-2.5 min-h-11 font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low"
          :disabled="!!pending"
          @click="summary ? clear() : emit('close')"
        >
          {{ summary ? "Pilih file lain" : "Batal" }}
        </button>
        <BankAction
          v-if="result || (preview && !total)"
          primary
          @click="emit('close')"
          >Selesai</BankAction
        >
        <BankAction
          v-else
          primary
          :disabled="!file || !!pending"
          class="disabled:opacity-50"
          @click="processFile(file)"
          ><MatriqLoader v-if="pending" size="small" /><Upload
            v-else
            class="size-4"
          />{{
            preview
              ? "Simpan " + preview.packs.length + " draf"
              : "Periksa file"
          }}</BankAction
        >
      </template>
    </ImportQuestionsModal>
  </Teleport>
</template>
<style scoped>
.quiz-download label {
  display: grid;
  gap: 6px;
  min-width: 0;
  color: #142c51;
  font-size: 0.875rem;
  font-weight: 700;
}
.quiz-download select {
  width: 100%;
  min-width: 0;
  min-height: 44px;
  padding: 8px 10px;
  border: 1px solid #64748b;
  border-radius: 12px;
  background: white;
  font-weight: 500;
}
</style>
