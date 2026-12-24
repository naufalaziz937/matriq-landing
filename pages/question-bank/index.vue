<script setup lang="ts">
import LipSelect from '~/components/question-bank/LipSelect.vue'

import { lipTopic, lipGroup, materialLabel } from '~/utils/lip'
import { subjectOptions } from '~/utils/curriculum'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  AlertCircle, BookOpenCheck, ChevronLeft, ChevronRight, CircleCheck, Clock3,
  EllipsisVertical, Eye, FileUp, FilePenLine, LibraryBig, Pencil, Plus,
  RefreshCw, Search, Trash2, Tag, Archive,
} from 'lucide-vue-next';
import ImportQuestionsModal from '~/components/question-bank/ImportQuestionsModal.vue';
import { useAuthStore } from '~/stores/api/auth';
import { useQuestionBankStore } from '~/stores/api/questionBank';
import { canAccessPage, ROLES } from '~/utils/roles';

definePageMeta({ layout: 'default' });

const authStore = useAuthStore();
const bank = useQuestionBankStore();
const { $appDialog } = useNuxtApp();
const ready = ref(false);
const menuId = ref<string | number | null>(null);
const deleteTarget = ref<any>(null);
const actionError = ref('');
const actionBusy = ref(false);
const showImport = ref(false);
const categoryDialog = ref(false);
const categoryBusy = ref(false);
const categoryError = ref('');
const categoryForm = ref({id:null as number|null,subtest:'PU',name:''});
const selectedIds = ref<Set<number>>(new Set());
const selectionScope = ref<'page' | 'filter' | 'all'>('page');
const bulkDialog = ref<{ selection: 'ids' | 'filter' | 'all'; count: number } | null>(null);
const confirmationText = ref('');
let searchTimer: ReturnType<typeof setTimeout> | undefined;

const subtests = subjectOptions;
const summaryCards = computed(() => [
  { label: 'Total Soal', value: bank.summary.total, icon: LibraryBig, tone: 'bg-pale-blue text-primary-container' },
  { label: 'Soal Aktif', value: bank.summary.active, icon: CircleCheck, tone: 'bg-success-soft text-success-emerald' },
  { label: 'Draft', value: bank.summary.draft, icon: FilePenLine, tone: 'bg-soft-orange text-on-secondary-container' },
  { label: 'Perlu Review', value: bank.summary.review, icon: Clock3, tone: 'bg-accent-purple-soft text-accent-purple' },
]);
const startRow = computed(() => bank.pagination.total ? (bank.pagination.page - 1) * bank.pagination.limit + 1 : 0);
const endRow = computed(() => Math.min(bank.pagination.page * bank.pagination.limit, bank.pagination.total));
const pageIds = computed(() => bank.questions.map(questionId).map(Number).filter(Number.isSafeInteger));
const pageSelected = computed(() => pageIds.value.length > 0 && pageIds.value.every(id => selectedIds.value.has(id)));
const selectedCount = computed(() => selectionScope.value === 'page' ? selectedIds.value.size : bank.pagination.total);
const hasFilters = computed(() => Object.values(bank.filters).some(value => String(value).trim()));

function questionId(item: any) { return item.id ?? item.question_id ?? item.soal_id; }
function questionText(item: any) { return item.question ?? item.pertanyaan ?? item.text ?? item.soal ?? 'Soal tanpa teks'; }
function subtestCode(item: any) {
  const value = item.subtest?.code ?? item.subtest?.name ?? item.subtest ?? item.subtes;
  return subtests.find((entry) => entry.code === value || entry.label === value)?.code ?? value ?? '—';
}
function categoryName(item: any) { return typeof item.category==='string'?materialLabel(item.subtest,item.category):item.category?.name ?? item.category?.nama ?? item.kategori?.nama ?? item.kategori ?? '—'; }
function difficultyLabel(item: any) {
  if (item.difficulty_level) return ({ 1: 'Fundamental', 2: 'Intermediate', 3: 'Advanced', 4: 'Mastery' } as Record<number, string>)[item.difficulty_level] || '—';
  return { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit', mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' }[String(item.difficulty ?? item.tingkat_kesulitan ?? '').toLowerCase()] ?? '—';
}
function statusLabel(item: any) {
  return { active: 'Aktif', aktif: 'Aktif', draft: 'Draft', review: 'Review', pending_review: 'Review', rejected: 'Ditolak' }[String(item.status ?? '').toLowerCase()] ?? '—';
}
function statusClass(item: any) {
  const status = statusLabel(item);
  return status === 'Aktif' ? 'bg-success-soft text-success-emerald' : status === 'Review' ? 'bg-soft-orange text-on-secondary-container' : status === 'Ditolak' ? 'bg-danger-soft text-danger-rose' : 'bg-surface-container text-outline';
}
function creatorName(item: any) { const user = item.created_by ?? item.creator; return user?.nama ?? user?.name ?? '—'; }
function creatorRole(item: any) { return Number((item.created_by ?? item.creator)?.role) === 1 ? 'Admin' : 'Tutor'; }
async function openCategories(){categoryDialog.value=true;categoryError.value='';try{await bank.fetchManagedCategories();}catch(e:any){categoryError.value=e?.data?.message||'Gagal memuat kategori.';}}
const newGroup = ref('')
const destination = ref('')
const lipTopics = computed(() => bank.categories.filter(c => c.subtest==='LIP' && lipGroup(c.name)!=='UNCLASSIFIED'))
const categories = computed(() => bank.categories.filter(c => (!bank.filters.subtest || c.subtest===bank.filters.subtest) && (!bank.filters.lip_group || lipGroup(c.name)===bank.filters.lip_group)))
function newCategory(){newGroup.value='';categoryForm.value={id:null,subtest:'PU',name:''};categoryError.value='';}
async function saveCategory(){categoryBusy.value=true;categoryError.value='';try{const name = categoryForm.value.subtest==='LIP' && newGroup.value && newGroup.value!=='UNCLASSIFIED' ? newGroup.value+' · '+categoryForm.value.name.trim():categoryForm.value.name;if(categoryForm.value.id)await bank.updateCategory(categoryForm.value.id,{name});else await bank.createCategory({...categoryForm.value,name});await bank.fetchManagedCategories();await bank.fetchQuestions();newCategory();}catch(e:any){categoryError.value=e?.data?.message||'Gagal menyimpan kategori.';}finally{categoryBusy.value=false;}}
async function archiveCategory(id:number){categoryError.value='';await $appDialog.confirm({title:'Arsipkan Kategori',message:'Kategori lama tetap terhubung dengan soal dan riwayat. Kategori tidak lagi tersedia untuk soal baru.',confirmText:'Arsipkan'},async()=>{try{await bank.archiveCategory(id);await bank.fetchManagedCategories();await bank.fetchQuestions();}catch(e:any){categoryError.value=e?.data?.message||'Gagal mengarsipkan kategori.';throw new Error(categoryError.value);}});}
async function deleteCategory(id:number){categoryError.value='';await $appDialog.confirm({title:'Hapus Kategori',message:'Kategori kosong ini akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.',type:'warning',confirmText:'Hapus Kategori'},async()=>{try{await bank.deleteCategory(id);await bank.fetchManagedCategories();await bank.fetchQuestions();}catch(e:any){categoryError.value=e?.data?.message||'Kategori masih digunakan atau gagal dihapus.';throw new Error(categoryError.value);}});}
function formatDate(value: string | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}
function detailsPath(item: any, edit = false) {
  const id = questionId(item);
  return id == null ? '/question-bank' : `/question-bank/${encodeURIComponent(id)}${edit ? '?edit=1' : ''}`;
}
async function refresh() { clearSelection(); await Promise.all([bank.fetchQuestions(), bank.fetchSummary()]); }
function clearSelection() { destination.value=''; selectedIds.value = new Set(); selectionScope.value = 'page'; bulkDialog.value = null; confirmationText.value = ''; }
function applyFilter() { clearTimeout(searchTimer); searching.value = false; clearSelection(); bank.pagination.page = 1; bank.fetchQuestions(); }
function changePage(next: number) {
  if (next < 1 || next > bank.pagination.totalPages) return;
  bank.pagination.page = next;
  bank.fetchQuestions();
}
function toggleOne(id: number, checked: boolean) { const next = new Set(selectedIds.value); checked ? next.add(id) : next.delete(id); selectedIds.value = next; selectionScope.value = 'page'; }
function togglePage(checked: boolean) { const next = new Set(selectedIds.value); for (const id of pageIds.value) checked ? next.add(id) : next.delete(id); selectedIds.value = next; selectionScope.value = 'page'; }
function selectAllMatching() { selectedIds.value = new Set(); selectionScope.value = hasFilters.value ? 'filter' : 'all'; }
function openBulkDelete(selection?: 'ids' | 'filter' | 'all') {
  const resolved = selection || (selectionScope.value === 'page' ? 'ids' : selectionScope.value);
  const count = resolved === 'ids' ? selectedIds.value.size : bank.pagination.total;
  if (!count) return;
  confirmationText.value = '';
  actionError.value = '';
  bulkDialog.value = { selection: resolved, count };
}
const forms: Record<string,string> = {
  multiple_choice: 'Pilihan Ganda Sederhana', multi: 'Pilihan Ganda Majemuk',
  matrix: 'Klasifikasi Pernyataan', short: 'Isian Singkat',
};
const searching = ref(false);
const busy = computed(() => searching.value || bank.isLoading || actionBusy.value);
type StatusReport = {changed:number; unchanged:number; skipped:{id:number;reason:string}[]};
const report = ref<StatusReport|null>(null);

async function changeStatus(status:'active'|'draft'|'classify') {
  if (busy.value || !selectedCount.value) return;
  const expected = selectedCount.value;
  const target = lipTopics.value.find(c=>Number(c.id)===Number(destination.value))
  if(status==='classify' && !target)return
  const action = status==='classify'?'Kelompokkan':status === 'active' ? 'Aktifkan' : 'Nonaktifkan';
  const scope = selectionScope.value;
  const selection = scope === 'page' ? { selection:'ids', ids:[...selectedIds.value] }
    : scope === 'filter' ? { selection:scope, filters:{...bank.filters} }
    : { selection:scope, confirmation:'STATUS' };
  const context = scope === 'filter' ? filterSummary() : scope === 'all' ? 'Seluruh Bank Soal' : 'Soal yang dicentang';
  const note = status==='classify'?`Topik baru ${target?.name}. Status soal tetap.`: status === 'active' ? 'Soal yang belum valid atau masih perlu persetujuan akan dilewati.'
    : 'Soal aktif akan menjadi draf. Riwayat latihan tetap tersimpan.';
  await $appDialog.confirm({
    title: `${action} ${expected} soal?`, message: `${context}. ${note}`, confirmText: action,
  }, async () => {
    if (actionBusy.value) return;
    actionBusy.value = true;
    report.value = null;
    actionError.value = '';
    try {
      const response = await bank.bulkStatus({ ...selection, ...(status==='classify'?{lip_category_id:Number(target?.id)}:{status}), expected }) as {data:StatusReport};
      report.value = response.data;
      bank.pagination.page = 1;
      await refresh();
    } catch {
      actionError.value = bank.error || 'Status soal belum diperbarui.';
      bank.error = '';
      throw new Error(actionError.value);
    } finally { actionBusy.value = false; }
  });
}

function filterSummary() { return [bank.filters.lip_group,forms[bank.filters.question_type],bank.filters.subtest && `Subtes: ${bank.filters.subtest}`, bank.filters.difficulty && `Level: ${difficultyLabel({ difficulty_level: Number(bank.filters.difficulty) })}`, bank.filters.category && `Kategori: ${bank.filters.category}`, bank.filters.status && `Status: ${bank.filters.status}`, bank.filters.search && `Pencarian: “${bank.filters.search}”`].filter(Boolean).join(' · '); }
async function confirmBulkDelete() {
  if (!bulkDialog.value || actionBusy.value) return;
  if (bulkDialog.value.selection === 'all' && confirmationText.value !== 'HAPUS') return;
  actionBusy.value = true; actionError.value = '';
  try {
    const body = bulkDialog.value.selection === 'ids' ? { selection: 'ids', ids: [...selectedIds.value] } : bulkDialog.value.selection === 'filter' ? { selection: 'filter', filters: { ...bank.filters } } : { selection: 'all', confirmation: confirmationText.value };
    const response = await bank.bulkDelete(body) as { data?: { deleted?: number } } | undefined;
    const deleted = Number(response?.data?.deleted || bulkDialog.value.count);
    bulkDialog.value = null; clearSelection();
    await refresh();
    if (bank.pagination.page > bank.pagination.totalPages) { bank.pagination.page = bank.pagination.totalPages; await bank.fetchQuestions(); }
    actionError.value = ''; bank.error = '';
    if (deleted) actionError.value = `success:${deleted} soal berhasil dihapus.`;
  } catch { actionError.value = bank.error || 'Gagal menghapus soal.'; bank.error = ''; }
  finally { actionBusy.value = false; }
}
function selectAction(item: any, action: 'view' | 'edit' | 'delete') {
  menuId.value = null;
  if (action === 'delete') {
    actionError.value = '';
    deleteTarget.value = item;
  } else navigateTo(detailsPath(item, action === 'edit'));
}
async function confirmDelete() {
  if (!deleteTarget.value || actionBusy.value || !canAccessPage(authStore.user?.role, 'question.delete')) return;
  const id = questionId(deleteTarget.value);
  if (id == null) return;
  actionBusy.value = true;
  actionError.value = '';
  try {
    await bank.deleteQuestion(id);
    deleteTarget.value = null;
    if (bank.questions.length === 1 && bank.pagination.page > 1) bank.pagination.page -= 1;
    await refresh();
  } catch {
    actionError.value = bank.error || 'Gagal menghapus soal.';
    bank.error = '';
  } finally {
    actionBusy.value = false;
  }
}

watch(() => bank.filters.search, () => {
  clearSelection(); searching.value = true;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFilter, 350);
});
onBeforeUnmount(() => clearTimeout(searchTimer));
onMounted(async () => {
  authStore.initializeAuth();
  if (!authStore.token) return navigateTo('/login');
  const user = await authStore.fetchCurrentUser();
  if (Number(user?.role) !== ROLES.ADMIN || !canAccessPage(user?.role, 'question-bank')) return navigateTo('/dashboard');
  ready.value = true;
  await refresh();
});
</script>

<template>
  <div v-if="ready" class="mx-auto w-full max-w-[1536px] min-w-0 px-4 pb-8 pt-2 sm:px-6 lg:px-8 lg:pb-10">
    <header class="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div><h1 class="font-headline-md text-headline-md text-on-surface">Bank Soal</h1><p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">Kelola seluruh soal latihan MatrIQ.</p></div>
      <div class="flex items-center gap-2 flex-wrap">
        <button type="button" class="inline-flex items-center gap-2 rounded-2xl border border-soft-blue px-4 py-2.5 font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low" @click="openCategories"><Tag class="h-4 w-4"/>Kategori/Topik</button>
        <BankAction v-if="canAccessPage(authStore.user?.role, 'question.ai-import')" @click="showImport = true"><FileUp class="h-4 w-4" />Import Excel</BankAction>
        <BankAction v-if="canAccessPage(authStore.user?.role, 'question.create')" primary to="/question-bank/create"><Plus class="h-4 w-4" />Tambah Soal</BankAction>
      </div>
    </header>

    <AdminMetricGrid :items="summaryCards" :loading="bank.isLoading" class="mb-5 grid-cols-2 xl:grid-cols-4" aria-label="Ringkasan Bank Soal" />

    <section class="min-w-0 rounded-3xl border border-soft-blue bg-surface-white p-4 shadow-sm sm:p-6">
      <div class="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto] 2xl:grid-cols-[1.5fr_repeat(5,minmax(0,1fr))_auto]">
        <label class="relative min-w-0 sm:col-span-2 xl:col-span-full 2xl:col-span-1"><Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" /><input v-model="bank.filters.search" type="search" aria-label="Cari soal" placeholder="Cari soal..." class="w-full rounded-2xl border border-outline-variant bg-surface-container-low py-2.5 pl-10 pr-3 font-body-sm text-body-sm text-on-surface outline-none focus:border-primary-container" /></label>
        <select v-app-select v-model="bank.filters.subtest" aria-label="Filter subtes" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="bank.filters.category='';bank.filters.lip_group='';applyFilter()"><option value="">Semua Subtes</option><option v-for="item in subtests" :key="item.code" :value="item.code">{{ item.label }}</option></select>
        <LipSelect v-if="bank.filters.subtest==='LIP'" filter v-model="bank.filters.lip_group" @update:model-value="bank.filters.category='';applyFilter()" />
        <select v-app-select v-model="bank.filters.category" aria-label="Filter kategori" :disabled="!bank.categories.length" class="min-w-0 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm disabled:opacity-50" @change="applyFilter"><option value="">{{ bank.categories.length ? 'Semua Kategori' : 'Kategori belum tersedia' }}</option><option v-for="category in categories" :key="category.id ?? category.name" :value="category.id ?? category.name">{{ category.name ?? category.nama }}</option></select>
        <select v-app-select v-model="bank.filters.difficulty" aria-label="Filter kesulitan" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="applyFilter"><option value="">Semua Tingkat</option><option value="1">Fundamental</option><option value="2">Intermediate</option><option value="3">Advanced</option><option value="4">Mastery</option></select>
        <select v-app-select v-model="bank.filters.question_type" aria-label="Filter bentuk soal" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="applyFilter"><option value="">Semua Bentuk</option><option v-for="(label, form) in forms" :key="form" :value="form">{{ label }}</option></select>
        <select v-app-select v-model="bank.filters.status" aria-label="Filter status" class="min-w-0 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface" @change="applyFilter"><option value="">Semua Status</option><option value="active">Aktif</option><option value="draft">Draft</option><option value="review">Review</option><option value="rejected">Ditolak</option></select>
        <button type="button" aria-label="Muat ulang Bank Soal" class="inline-flex items-center justify-center rounded-2xl border border-outline-variant px-3 py-2.5 text-on-surface-variant hover:bg-surface-container-low" :disabled="bank.isLoading" @click="refresh"><RefreshCw class="h-4 w-4" :class="bank.isLoading ? 'animate-spin' : ''" /></button>
      </div>

      <div v-if="report" role="status" class="mb-4 rounded-xl bg-pale-blue p-3 text-sm">
        <button type="button" class="float-right font-semibold underline" @click="report = null">Tutup</button>
        {{ report.changed }} soal diperbarui, {{ report.unchanged }} sudah sesuai, {{ report.skipped.length }} dilewati.
        <details v-if="report.skipped.length" class="mt-2 max-h-48 overflow-auto">
          <summary class="cursor-pointer font-semibold">Lihat alasan</summary>
          <p v-for="row in report.skipped" :key="row.id">#{{ row.id }} · {{ row.reason }}</p>
        </details>
      </div>
      <fieldset v-if="bank.questions.length" :disabled="busy" class="mb-4 flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-soft-blue bg-surface-container-low px-4 py-3 text-sm disabled:opacity-60">
        <label class="flex items-center gap-2 font-semibold"><input type="checkbox" :disabled="busy || selectionScope !== 'page'" :checked="selectionScope !== 'page' || pageSelected" @change="togglePage(($event.target as HTMLInputElement).checked)">Pilih halaman ini</label>
        <button v-if="selectionScope === 'page'" type="button" class="font-semibold text-primary-container underline" @click="selectAllMatching">Pilih semua {{ bank.pagination.total }} soal {{ hasFilters ? 'sesuai filter' : 'di Bank Soal' }}</button>
        <template v-if="selectedCount">
          <div v-if="bank.filters.subtest==='LIP'" class="flex w-full flex-wrap items-center gap-2">
            <select v-app-select v-model="destination" aria-label="Topik tujuan" class="min-w-0 rounded-xl border border-soft-blue p-2">
              <option value="">Pilih topik tujuan</option>
              <option v-for="c in lipTopics" :key="c.id" :value="c.id">{{c.name}}</option>
            </select>
            <button type="button" :disabled="!destination" class="rounded-xl bg-amber-300 px-3 py-2 font-bold text-blue-950 disabled:opacity-50" @click="changeStatus('classify')">Kelompokkan</button>
          </div>
          <strong class="ml-auto">{{ selectedCount }} soal dipilih</strong>
          <button type="button" class="rounded-xl bg-primary-container px-3 py-2 font-semibold text-white" @click="changeStatus('active')">Aktifkan</button>
          <button type="button" class="rounded-xl bg-soft-orange px-3 py-2 font-semibold text-on-secondary-container" @click="changeStatus('draft')">Nonaktifkan</button>
          <button type="button" class="rounded-xl bg-danger-rose px-3 py-2 font-semibold text-white" @click="openBulkDelete()">Hapus Terpilih</button>
          <button type="button" class="rounded-xl border border-soft-blue px-3 py-2" @click="clearSelection">Batal Pilih</button>
        </template>
        <button v-else type="button" class="ml-auto rounded-xl border border-danger-rose px-3 py-2 font-semibold text-danger-rose" @click="openBulkDelete('all')">Hapus Seluruh Bank Soal</button>
      </fieldset>
      <p v-if="actionError" role="status" class="mb-4 rounded-xl px-3 py-2 text-sm" :class="actionError.startsWith('success:') ? 'bg-success-soft text-success-emerald' : 'bg-danger-soft text-danger-rose'">{{ actionError.replace(/^success:/,'') }}</p>

      <div v-if="bank.isLoading" class="space-y-3" aria-label="Memuat soal"><div v-for="n in 5" :key="n" class="h-16 animate-pulse rounded-2xl bg-surface-container-low" /></div>
      <div v-else-if="bank.error" role="alert" class="flex flex-col items-center py-12 text-center"><AlertCircle class="mb-3 h-9 w-9 text-danger-rose" /><h2 class="font-title-md text-title-md text-on-surface">Gagal memuat Bank Soal</h2><p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">{{ bank.error }}</p><button type="button" class="mt-4 inline-flex items-center gap-2 rounded-2xl bg-primary-container px-4 py-2.5 font-label-sm text-label-sm text-white" @click="refresh"><RefreshCw class="h-4 w-4" />Coba Lagi</button></div>
      <div v-else-if="!bank.questions.length" class="flex flex-col items-center py-8 text-center">
        <h2 class="font-title-md text-title-md text-on-surface">{{ hasFilters ? 'Tidak ada soal yang cocok' : 'Belum ada soal' }}</h2>
        <p class="mt-1 text-sm text-on-surface-variant">{{ hasFilters ? 'Coba ubah kata kunci atau filter soal.' : 'Tambahkan soal pertama atau gunakan Import Excel.' }}</p>
        <NuxtLink to="/question-bank/create" class="mt-4 inline-flex items-center gap-2 rounded-2xl bg-primary-container px-4 py-2.5 font-label-sm text-label-sm text-white"><Plus class="h-4 w-4" />Tambah Soal</NuxtLink>
      </div>
      <template v-else>
        <div class="hidden min-w-0 overflow-x-auto md:block">
          <table class="w-full min-w-[800px] text-left font-body-sm text-body-sm"><thead class="border-b border-soft-blue font-caption text-caption text-outline"><tr><th class="px-3 py-3"><input type="checkbox" aria-label="Pilih semua soal di halaman" :disabled="busy || selectionScope !== 'page'" :checked="selectionScope !== 'page' || pageSelected" @change="togglePage(($event.target as HTMLInputElement).checked)"></th><th class="px-3 py-3">Soal</th><th class="px-3 py-3">Subtes</th><th class="px-3 py-3">Kategori</th><th class="px-3 py-3">Kesulitan</th><th class="px-3 py-3">Status</th><th class="px-3 py-3">Dibuat Oleh</th><th class="px-3 py-3">Tanggal</th><th class="px-3 py-3">Aksi</th></tr></thead><tbody class="divide-y divide-soft-blue"><tr v-for="(item, index) in bank.questions" :key="questionId(item) ?? index" class="hover:bg-surface-container-low"><td class="px-3 py-4"><input type="checkbox" :aria-label="`Pilih soal ${questionId(item)}`" :disabled="busy || selectionScope !== 'page'" :checked="selectionScope !== 'page' || selectedIds.has(Number(questionId(item)))" @change="toggleOne(Number(questionId(item)), ($event.target as HTMLInputElement).checked)"></td><td class="max-w-[280px] px-3 py-4"><p class="line-clamp-2 font-semibold text-on-surface">{{ questionText(item) }}</p></td><td class="px-3 py-4 text-on-surface-variant">{{ subtestCode(item) }}</td><td class="px-3 py-4 text-on-surface-variant">{{ categoryName(item) }}</td><td class="px-3 py-4 text-on-surface-variant">{{ difficultyLabel(item) }}</td><td class="px-3 py-4"><span class="rounded-full px-2.5 py-1 font-caption text-caption" :class="statusClass(item)">{{ statusLabel(item) }}</span></td><td class="px-3 py-4 text-on-surface-variant"><span class="block">{{ creatorName(item) }}</span><span class="mt-1 inline-flex rounded-full bg-pale-blue px-2 py-0.5 text-[10px] text-primary-container">{{ creatorRole(item) }}</span></td><td class="px-3 py-4 text-on-surface-variant">{{ formatDate(item.created_at) }}</td><td class="relative px-3 py-4"><button type="button" :aria-label="`Aksi soal ${questionId(item) ?? index}`" class="rounded-xl p-2 text-on-surface-variant hover:bg-surface-container" @click="menuId = menuId === (questionId(item) ?? index) ? null : (questionId(item) ?? index)"><EllipsisVertical class="h-4 w-4" /></button><div v-if="menuId === (questionId(item) ?? index)" class="absolute right-3 top-12 z-20 min-w-36 rounded-2xl border border-soft-blue bg-white p-1 shadow-lg"><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-surface-container-low" @click="selectAction(item, 'view')"><Eye class="h-4 w-4" />Lihat Detail</button><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-surface-container-low" @click="selectAction(item, 'edit')"><Pencil class="h-4 w-4" />Edit</button><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-danger-rose hover:bg-danger-soft" @click="selectAction(item, 'delete')"><Trash2 class="h-4 w-4" />Hapus</button></div></td></tr></tbody></table>
        </div>
        <div class="space-y-3 md:hidden"><article v-for="(item, index) in bank.questions" :key="questionId(item) ?? index" class="relative rounded-2xl border border-soft-blue p-4"><div class="flex items-start gap-2"><input type="checkbox" class="mt-1" :aria-label="`Pilih soal ${questionId(item)}`" :disabled="busy || selectionScope !== 'page'" :checked="selectionScope !== 'page' || selectedIds.has(Number(questionId(item)))" @change="toggleOne(Number(questionId(item)), ($event.target as HTMLInputElement).checked)"><h3 class="line-clamp-2 min-w-0 flex-1 font-label-md text-label-md text-on-surface">{{ questionText(item) }}</h3><button type="button" :aria-label="`Aksi soal ${questionId(item) ?? index}`" class="shrink-0 rounded-xl p-2 text-on-surface-variant" @click="menuId = menuId === (questionId(item) ?? index) ? null : (questionId(item) ?? index)"><EllipsisVertical class="h-4 w-4" /></button></div><div class="mt-3 flex flex-wrap gap-2 font-caption text-caption"><span class="rounded-full bg-pale-blue px-2.5 py-1 text-primary-container">{{ subtestCode(item) }}</span><span class="rounded-full bg-surface-container px-2.5 py-1 text-outline">{{ categoryName(item) }}</span><span class="rounded-full bg-surface-container px-2.5 py-1 text-outline">{{ difficultyLabel(item) }}</span><span class="rounded-full px-2.5 py-1" :class="statusClass(item)">{{ statusLabel(item) }}</span></div><p class="mt-2 text-xs text-outline">Dibuat oleh {{ creatorName(item) }} · {{ creatorRole(item) }}</p><div v-if="menuId === (questionId(item) ?? index)" class="absolute right-3 top-12 z-20 min-w-36 rounded-2xl border border-soft-blue bg-white p-1 shadow-lg"><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-body-sm" @click="selectAction(item, 'view')"><Eye class="h-4 w-4" />Lihat Detail</button><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-body-sm" @click="selectAction(item, 'edit')"><Pencil class="h-4 w-4" />Edit</button><button type="button" class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-body-sm text-danger-rose" @click="selectAction(item, 'delete')"><Trash2 class="h-4 w-4" />Hapus</button></div></article></div>
        <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-soft-blue pt-4 font-caption text-caption text-outline"><span>Menampilkan {{ startRow }}–{{ endRow }} dari {{ bank.pagination.total }} soal</span><div class="flex items-center gap-2"><button type="button" aria-label="Halaman sebelumnya" class="rounded-xl border border-soft-blue p-2 disabled:opacity-40" :disabled="bank.pagination.page <= 1" @click="changePage(bank.pagination.page - 1)"><ChevronLeft class="h-4 w-4" /></button><span>Halaman {{ bank.pagination.page }} / {{ bank.pagination.totalPages }}</span><button type="button" aria-label="Halaman berikutnya" class="rounded-xl border border-soft-blue p-2 disabled:opacity-40" :disabled="bank.pagination.page >= bank.pagination.totalPages" @click="changePage(bank.pagination.page + 1)"><ChevronRight class="h-4 w-4" /></button></div></div>
      </template>
    </section>

    <div v-if="deleteTarget" class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4" @click.self="deleteTarget = null"><div role="alertdialog" aria-modal="true" v-app-modal aria-label="Konfirmasi hapus soal" class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><h2 class="font-title-md text-title-md text-on-surface">Hapus soal?</h2><p class="mt-2 font-body-sm text-body-sm text-on-surface-variant">Soal ini akan dihapus permanen.</p><p v-if="actionError" role="alert" class="mt-3 font-body-sm text-body-sm text-danger-rose">{{ actionError }}</p><div class="mt-6 flex justify-end gap-2"><button type="button" class="rounded-xl border border-soft-blue px-4 py-2.5 font-label-sm text-label-sm" @click="deleteTarget = null">Batal</button><button type="button" :disabled="actionBusy" class="inline-flex items-center gap-2 rounded-xl bg-danger-rose px-4 py-2.5 font-label-sm text-label-sm text-white disabled:opacity-60" @click="confirmDelete"><MatriqLoader size="small" v-if="actionBusy" />Hapus Soal</button></div></div></div>

    <div v-if="bulkDialog" class="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4" @click.self="!actionBusy && (bulkDialog = null)"><div role="alertdialog" aria-modal="true" v-app-modal aria-label="Konfirmasi bulk delete soal" class="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><h2 class="font-title-md text-title-md">{{ bulkDialog.selection === 'all' ? 'Hapus seluruh Bank Soal?' : `Hapus ${bulkDialog.count} soal?` }}</h2><p class="mt-2 text-sm text-on-surface-variant">{{ bulkDialog.selection === 'filter' ? `Hanya soal sesuai filter berikut yang akan dihapus: ${filterSummary()}.` : bulkDialog.selection === 'all' ? 'Tindakan ini mencakup seluruh Bank Soal dan tidak dapat dibatalkan.' : 'Hanya soal yang dipilih akan dihapus.' }}</p><label v-if="bulkDialog.selection === 'all'" class="mt-4 block text-sm font-semibold">Ketik HAPUS untuk melanjutkan<input v-model="confirmationText" autocomplete="off" class="mt-1 w-full rounded-xl border border-outline-variant px-3 py-2"></label><p v-if="actionError && !actionError.startsWith('success:')" class="mt-3 text-sm text-danger-rose">{{ actionError }}</p><div class="mt-6 flex justify-end gap-2"><button type="button" :disabled="actionBusy" class="rounded-xl border border-soft-blue px-4 py-2.5" @click="bulkDialog = null">Batal</button><button type="button" :disabled="actionBusy || (bulkDialog.selection === 'all' && confirmationText !== 'HAPUS')" class="inline-flex items-center gap-2 rounded-xl bg-danger-rose px-4 py-2.5 font-semibold text-white disabled:opacity-50" @click="confirmBulkDelete"><MatriqLoader size="small" v-if="actionBusy" />{{ actionBusy ? `Menghapus ${bulkDialog.count} soal...` : `Hapus ${bulkDialog.count} Soal` }}</button></div></div></div>

    <div v-if="categoryDialog" class="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/50 p-4" @click.self="categoryDialog=false">
      <section role="dialog" aria-modal="true" v-app-modal="() => categoryDialog=false" aria-label="Kelola kategori topik" class="app-dialog-frame w-full max-w-2xl rounded-3xl bg-white shadow-2xl">
        <header class="flex items-center justify-between gap-2">
          <h2 class="font-bold">Kelola Kategori/Topik</h2>
          <button aria-label="Tutup kategori" class="min-h-11 rounded-xl px-3 text-sm hover:bg-pale-blue" @click="categoryDialog=false">Tutup</button>
        </header>
        <div class="app-dialog-body">
          <form class="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" @submit.prevent="saveCategory">
            <select v-app-select v-model="categoryForm.subtest" aria-label="Subtes kategori" :disabled="!!categoryForm.id" class="rounded-xl border border-soft-blue px-3 py-2">
              <option v-for="s in subtests" :key="s.code" :value="s.code">{{s.code}} · {{s.label}}</option>
            </select>
            <LipSelect v-if="categoryForm.subtest==='LIP'" v-model="newGroup" :review="newGroup==='UNCLASSIFIED'" />
            <input v-model="categoryForm.name" required maxlength="100" aria-label="Nama kategori" placeholder="Nama kategori" class="rounded-xl border border-soft-blue px-3 py-2">
            <button :disabled="categoryBusy" class="min-h-11 rounded-xl bg-primary-container px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{{categoryForm.id?'Simpan':'Tambah'}}</button>
          </form>
          <p v-if="categoryError" role="alert" class="mt-3 text-sm text-danger-rose">{{categoryError}}</p>
          <div class="mt-4 divide-y divide-soft-blue">
            <div v-for="c in bank.categoryManagement" :key="c.id" class="flex flex-wrap items-center gap-2 py-3 text-sm">
              <span class="mr-auto"><strong>{{c.name}}</strong><small class="ml-2 text-xs text-outline">{{c.subtest}} · {{c.question_count}} soal{{c.archived_at?' · Diarsipkan':''}}</small></span>
              <button v-if="!c.archived_at" class="min-h-11 rounded-lg border px-3" @click="newGroup=lipGroup(c.name);categoryForm={id:c.id,subtest:c.subtest,name:lipTopic(c.name)}">Edit</button>
              <button v-if="!c.archived_at" class="min-h-11 rounded-lg border px-3" @click="archiveCategory(c.id)">Arsipkan</button>
              <button v-if="!Number(c.question_count)" class="min-h-11 rounded-lg border border-rose-200 px-3 text-danger-rose" @click="deleteCategory(c.id)">Hapus</button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <ImportQuestionsModal v-if="showImport" @close="showImport = false" @imported="refresh" />
  </div>
</template>
