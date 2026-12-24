<script setup lang="ts">
import { materialLabel } from '~/utils/lip'
import { ref, computed } from "vue";
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,

} from "lucide-vue-next";
import { useQuestionBankStore } from "~/stores/api/questionBank";

const props = defineProps<{
  heading?: string;
  hint?: string;
  limitBytes?: number;
  locked?: boolean;
  reviewing?: boolean;
  finished?: boolean;
}>();
const emit = defineEmits<{ (e: "close"): void; (e: "imported"): void; (e:"clear"):void }>();

const bank = useQuestionBankStore();
const { $appDialog } = useNuxtApp();

const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const selectedFile = ref<File | null>(null);
const validating = ref(false);
const importing = ref(false);
const importResult = ref<{
  success: boolean;
  message: string;
  data: { success: any[]; errors: any[] };
} | null>(null);
const preview = ref<{
  total: number;
  skipped?: number;
  valid: number;
  invalid: number;
  rows: any[];
} | null>(null);
const previewFilter = ref<"all" | "valid" | "error">("all");
const localError = ref("");

const maxBytes = props.limitBytes ?? 5 * 1024 * 1024;
const limitLabel = props.limitBytes ? (maxBytes / 1_000_000).toLocaleString("id-ID") : "5";

const fileLabel = computed(() => {
  if (!selectedFile.value) return null;
  const size = (selectedFile.value.size / 1024).toFixed(1);
  return `${selectedFile.value.name} (${size} KB)`;
});
const filteredRows = computed(
  () =>
    preview.value?.rows.filter(
      (row) =>
        previewFilter.value === "all" || row.status === previewFilter.value,
    ) || [],
);

function onDragOver(e: DragEvent) {
  e.preventDefault();
  isDragging.value = true;
}
function onDragLeave() {
  isDragging.value = false;
}
function onDrop(e: DragEvent) {
  e.preventDefault();
  isDragging.value = false;
  if (props.locked) return;
  if (props.limitBytes && e.dataTransfer?.files.length !== 1) {
    reset();
    localError.value = "Pilih satu file Excel.";
    return;
  }
  const file = e.dataTransfer?.files?.[0];
  if (file) setFile(file);
}
function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) setFile(file);
}
function setFile(file: File) {
  if (props.locked) return;
  if (props.limitBytes) reset();
  localError.value = "";
  importResult.value = null;
  const name = file.name.toLowerCase();
  if (!name.endsWith(".xlsx")) {
    localError.value = "Format file harus Excel (.xlsx)";
    return;
  }
  if (file.size > maxBytes) {
    localError.value = "Ukuran file maksimal " + limitLabel + " MB";
    return;
  }
  if (props.limitBytes && !file.size) {
    localError.value = "File kosong. Pilih file Excel yang berisi data.";
    return;
  }
  selectedFile.value = file;
  preview.value = null;
}

const part=ref(1)
async function downloadTemplate(exporting=false,empty=false) {
  localError.value = '';
  const { url, token } = bank.getTemplateUrl();
  try {
    const response = await fetch(exporting?url+"?export=1&page="+(part.value-1):url+(empty?'?empty=1':''), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error("Gagal mengunduh template");
    const blob = await response.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = exporting?"bank-soal.xlsx":empty?"bank-soal-kosong.xlsx":"bank-soal-contoh.xlsx";
    a.click();
    URL.revokeObjectURL(a.href);
  } catch {
    localError.value = "Gagal mengunduh template. Coba lagi.";
  }
}

async function validateFile() {
  if (!selectedFile.value || validating.value) return;
  localError.value = "";
  validating.value = true;
  try {
    const formData = new FormData();
    formData.append("file", selectedFile.value);
    const result: any = await bank.validateImport(formData);
    preview.value = result.data;
    previewFilter.value = "all";
  } catch (err: any) {
    localError.value = err?.data?.message || "Gagal memvalidasi file soal.";
  } finally {
    validating.value = false;
  }
}

async function doImport() {
  if (!selectedFile.value || importing.value) return;
  if (!preview.value?.valid || preview.value.invalid > 0) return;
  await $appDialog.confirm({
    title: 'Konfirmasi Import',
    message: `${preview.value.valid} soal siap diimport. Lanjutkan?`,
    confirmText: 'Import Soal',
  }, async () => {
    localError.value = '';
    importing.value = true;
    importResult.value = null;
    try {
      const formData = new FormData();
      formData.append('file', selectedFile.value!);
      const result: any = await bank.importQuestions(formData);
      importResult.value = result;
      selectedFile.value = null;
      preview.value = null;
      if (result?.data?.success?.length > 0) emit('imported');
    } catch (err: any) {
      localError.value = err?.data?.message || bank.error || 'Gagal mengimpor soal.';
      throw new Error(localError.value);
    } finally {
      importing.value = false;
    }
  });
}

function reset() {
  if (props.locked) return;
  emit("clear");
  selectedFile.value = null;
  preview.value = null;
  importResult.value = null;
  localError.value = "";
  previewFilter.value = "all";
  if (fileInput.value) fileInput.value.value = "";
}
</script>

<template>
  <!-- Backdrop -->
  <div
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden overscroll-contain bg-slate-950/50 p-4"
    @click.self="!locked && emit('close')"
  >
    <div
      role="dialog"
      aria-modal="true" v-app-modal
      :aria-label="heading || 'Import soal dari Excel'"
      class="app-dialog-frame w-full max-w-xl rounded-3xl bg-white shadow-2xl"
      style="max-height: 90dvh"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 items-center justify-between gap-2 border-b border-soft-blue bg-blue-50 px-4 py-4 sm:px-6"
      >
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 items-center justify-center rounded-2xl bg-pale-blue"
          >
            <FileSpreadsheet class="h-5 w-5 text-primary-container" />
          </div>
          <div>
            <h2 class="font-title-md text-title-md text-on-surface">
              {{ heading || 'Import Soal dari Excel' }}
            </h2>
            <p class="font-caption text-caption text-outline">
              {{ hint || 'Unggah file .xlsx, maksimal 500 soal per file' }}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal"
          :disabled="locked"
          class="rounded-xl p-2 text-outline hover:bg-surface-container-low"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <!-- Body (scrollable) -->
      <div
        class="app-dialog-body space-y-5"
      >
        <div v-if="!$slots.downloads" class="flex flex-wrap items-center gap-3"><label>Bagian (500 soal)<input v-model.number="part" type="number" min="1" class="w-16 rounded-lg border p-2"></label><button class="learning-action" type="button" @click="downloadTemplate(true)">Ekspor soal</button></div>
        <slot name="downloads">
          <section class="space-y-3 rounded-2xl border border-soft-blue bg-surface-container-low p-4">
            <h3 class="font-bold text-on-surface">Unduh template Excel</h3>
            <p class="text-sm text-on-surface">Isi satu atau beberapa lembar. Pilih <b>IMPORT</b> di kolom aksi untuk soal yang akan disimpan. Baris <b>CONTOH</b> dilewati.</p>
            <div class="flex flex-wrap gap-3">
              <button type="button" class="learning-action" @click="downloadTemplate()">
                <Download class="size-4"/>Template dengan Contoh Soal
              </button>
              <button type="button" class="learning-action learning-action--quiet" @click="downloadTemplate(false,true)">
                <Download class="size-4"/>Template Kosong
              </button>
            </div>
          </section>
        </slot>
        <!-- Drop zone -->
        <div
          v-if="!importResult && !preview && !reviewing && !finished"
          class="relative flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer"
          :class="
            isDragging
              ? 'border-primary-container bg-pale-blue'
              : 'border-outline-variant bg-surface-container-low hover:border-primary-container hover:bg-pale-blue'
          "
          @dragover="onDragOver"
          @dragleave="onDragLeave"
          @drop="onDrop"
          @click="!locked && fileInput?.click()"
        >
          <input
            ref="fileInput"
            type="file"
            accept=".xlsx"
            :disabled="locked"
            :tabindex="limitBytes ? -1 : undefined"
            @click.stop
            class="sr-only"
            @change="onFileChange"
          />
          <Upload class="mb-3 h-9 w-9 text-primary-container" />
          <p class="font-label-md text-label-md text-on-surface">
            {{
              limitBytes ? "Tarik file Excel ke sini" : selectedFile ? "Ganti file" : "Klik atau drag & drop file di sini"
            }}
          </p>
          <p class="mt-1 font-caption text-caption text-outline">
            {{ limitBytes ? '.xlsx · Maksimal ' + limitLabel + ' MB' : 'Mendukung .xlsx · Maks 5 MB · 500 soal' }}
          </p>
          <BankAction v-if="limitBytes" class="mt-3" :disabled="locked" @click.stop="fileInput?.click()">{{ selectedFile ? "Ganti file" : "Pilih file" }}</BankAction>
        </div>

        <!-- Selected file chip -->
        <div
          v-if="selectedFile && !importResult && !finished"
          class="flex items-center gap-3 rounded-2xl border border-soft-blue bg-surface-container-low px-4 py-3"
        >
          <FileSpreadsheet class="h-5 w-5 shrink-0 text-success-emerald" />
          <span :data-tip="fileLabel || undefined"
            class="min-w-0 flex-1 truncate font-body-sm text-body-sm text-on-surface"
            >{{ fileLabel }}</span
          >
          <button
            type="button"
            aria-label="Hapus file"
            :disabled="locked"
            class="rounded-lg p-1 text-outline hover:text-danger-rose"
            @click.stop="reset"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Local error -->
        <p
          v-if="localError"
          role="alert"
          class="rounded-2xl bg-danger-soft px-4 py-3 font-body-sm text-body-sm text-danger-rose"
        >
          {{ localError }}
        </p>

        <slot name="review" :file="selectedFile" />
        <!-- Validation preview -->
        <div v-if="preview && !importResult" class="space-y-4">
          <p v-if="preview.skipped" class="text-sm font-semibold">{{preview.skipped}} baris contoh dilewati.</p>
          <p v-if="!preview.total" role="status" class="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Belum ada soal untuk diimpor. Isi baris baru dengan aksi IMPORT, lalu unggah kembali.</p>
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="rounded-2xl bg-surface-container-low p-3">
              <strong class="block text-on-surface">{{ preview.total }}</strong
              ><span class="font-caption text-caption text-outline"
                >Ditemukan</span
              >
            </div>
            <div class="rounded-2xl bg-success-soft p-3">
              <strong class="block text-success-emerald">{{
                preview.valid
              }}</strong
              ><span class="font-caption text-caption text-outline">Valid</span>
            </div>
            <div class="rounded-2xl bg-danger-soft p-3">
              <strong class="block text-danger-rose">{{
                preview.invalid
              }}</strong
              ><span class="font-caption text-caption text-outline">Error</span>
            </div>
          </div>
          <div class="flex gap-2">
            <button
              v-for="item in [
                { value: 'all', label: 'Semua' },
                { value: 'valid', label: 'Valid' },
                { value: 'error', label: 'Error' },
              ]"
              :key="item.value"
              type="button"
              class="rounded-xl px-3 py-2 font-caption text-caption"
              :class="
                previewFilter === item.value
                  ? 'bg-primary-container text-white'
                  : 'bg-surface-container text-on-surface-variant'
              "
              @click="previewFilter = item.value as any"
            >
              {{ item.label }}
            </button>
          </div>
          <ul class="divide-y divide-blue-100 rounded-2xl border border-blue-100">
            <li v-for="row in filteredRows" :key="JSON.stringify([row.sheet,row.row])" class="space-y-2 p-3 text-xs">
              <div class="flex flex-wrap items-center gap-2">
                <strong><span v-if="row.sheet">{{ row.sheet }} · </span>Baris {{ row.row }}</strong>
                <span>{{ row.data?.subtest || '—' }} · Level {{ row.data?.difficulty_level || '—' }}</span>
                <span :class="row.status === 'valid' ? 'bg-success-soft' : 'bg-danger-soft'" class="rounded-full px-2 py-1">{{ row.status === 'valid' ? 'Valid' : 'Error' }}</span>
              </div>
              <p>{{ row.data?.category ? materialLabel(row.data.subtest || '', row.data.category) : '—' }}</p>
              <details v-if="row.data?.question"><summary class="cursor-pointer font-semibold text-blue-800">Lihat pertanyaan</summary><p class="mt-1 whitespace-pre-wrap">{{ row.data.question }}</p>
                <template v-if="row.status==='valid'">
                  <p v-if="row.data.options?.[0]?.labels">{{row.data.options[0].labels.join(' / ')}}</p>
                  <p v-for="o in row.data.options" :key="o.key">{{o.key?o.key+'. '+o.text:o.format}}</p>
                  <p class="mt-2 font-semibold">Kunci · {{row.data.correct_answer}}</p>
                  <p class="whitespace-pre-wrap">{{row.data.explanation}}</p>
                </template></details>
              <p v-if="row.error" class="text-rose-800">{{ row.error }}</p>
            </li>
          </ul>
          <p
            v-if="preview.invalid"
            role="alert"
            class="rounded-2xl bg-danger-soft px-4 py-3 font-body-sm text-body-sm text-danger-rose"
          >
            Perbaiki semua baris error pada file, lalu unggah ulang. Import
            dinonaktifkan agar tidak terjadi penyimpanan sebagian.
          </p>
        </div>

        <!-- Import result -->
        <div v-if="importResult" class="space-y-3">
          <!-- Summary banner -->
          <div
            class="flex items-start gap-3 rounded-2xl px-4 py-3"
            :class="
              importResult.data.errors.length === 0
                ? 'bg-success-soft'
                : importResult.data.success.length > 0
                  ? 'bg-soft-orange'
                  : 'bg-danger-soft'
            "
          >
            <CheckCircle2
              v-if="importResult.data.errors.length === 0"
              class="mt-0.5 h-5 w-5 shrink-0 text-success-emerald"
            />
            <AlertCircle
              v-else
              class="mt-0.5 h-5 w-5 shrink-0"
              :class="
                importResult.data.success.length > 0
                  ? 'text-on-secondary-container'
                  : 'text-danger-rose'
              "
            />
            <div>
              <p class="font-label-sm text-label-sm text-on-surface">
                {{ importResult.message }}
              </p>
              <p class="mt-1 font-caption text-caption text-outline">
                {{ importResult.data.success.length }} soal berhasil ·
                {{ importResult.data.errors.length }} soal gagal
              </p>
            </div>
          </div>

          <p
            class="rounded-2xl border border-soft-blue bg-surface-container-low px-4 py-3 font-body-sm text-body-sm text-on-surface-variant"
          >
            {{ importResult.data.success.length }} soal diproses ·
            {{ importResult.data.success.length }} berhasil diimport · 0 gagal
          </p>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-soft-blue px-4 py-4 sm:px-6"
      >
        <slot name="actions" :file="selectedFile" :reset="reset">
        <button
          v-if="importResult"
          type="button"
          class="rounded-2xl border border-outline-variant px-4 py-2.5 font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low"
          @click="reset"
        >
          Import Lagi
        </button>
        <button
          v-else
          type="button"
          class="rounded-2xl border border-outline-variant px-4 py-2.5 font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low"
          @click="emit('close')"
        >
          Batal
        </button>

        <button
          v-if="!importResult && !preview"
          type="button"
          :disabled="!selectedFile || validating"
          class="inline-flex items-center gap-2 rounded-2xl bg-primary-container px-5 py-2.5 font-label-sm text-label-sm text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
          @click="validateFile"
        >
          <MatriqLoader size="small" v-if="validating" />
          <Upload v-else class="h-4 w-4" />
          <span v-if="!validating">Parse &amp; Validasi</span>
        </button>
        <button
          v-else-if="preview"
          type="button"
          :disabled="!preview.valid || preview.invalid > 0 || importing"
          class="inline-flex items-center gap-2 rounded-2xl bg-primary-container px-5 py-2.5 font-label-sm text-label-sm text-white hover:bg-brand-700 disabled:opacity-50 transition-colors"
          @click="doImport"
        >
          <MatriqLoader size="small" v-if="importing" />
          <Upload v-else class="h-4 w-4" />
          <span v-if="!importing">Import {{preview.valid}} Soal</span>
        </button>
        <button
          v-else
          type="button"
          class="rounded-2xl bg-primary-container px-5 py-2.5 font-label-sm text-label-sm text-white hover:bg-brand-700"
          @click="emit('close')"
        >
          Selesai
        </button>
        </slot>
      </div>
    </div>
  </div>
</template>
