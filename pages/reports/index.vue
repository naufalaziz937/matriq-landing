<script setup>
import { subjectCodes } from '~/utils/curriculum'
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { FileDown, FileSpreadsheet, RefreshCw, Search, Users, ClipboardList, BookOpenCheck, ListChecks, GraduationCap, ChartNoAxesCombined, Target, Flag } from 'lucide-vue-next';
import { useAuthStore } from '~/stores/api/auth';
import { useAdminSettingsStore } from '~/stores/api/adminSettings';
import { canAccessPage } from '~/utils/roles';
import PageHero from '~/components/learning/PageHero.vue';

definePageMeta({ layout: 'default' });
const route = useRoute();
const auth = useAuthStore();
const settingsStore=useAdminSettingsStore();
const ready = ref(false), loading = ref(false), downloading = ref(false), error = ref('');
const exportOpen = ref(false), exportFormat = ref('xlsx'), exportScope = ref('filtered'), exportError = ref(''), downloadNotice = ref('');
const types = ref([]), recent = ref([]), selected = ref('');
const campuses = ref([]), programs = ref([]);
const preview = ref({ rows:[],columns:[],total:0,available:true });
const filters = reactive({ role:'',status:'',province:'',campus_id:'',prodi_code:'',platform:'',min_score:'',max_score:'',subtest:'',category:'',difficulty:'',date_from:'',date_to:'',include_answers:false,search:'' });
const icons = { users:Users,'tryout-recap':ClipboardList,'study-progress':BookOpenCheck,questions:ListChecks,tutors:GraduationCap,analytics:ChartNoAxesCombined,targets:Target,moderation:Flag };
const card='learning-card';
const input='min-w-0 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm text-on-surface outline-none focus:border-primary-container';
const active = computed(() => types.value.find(item => item.id===selected.value));
const preferredFormat=computed(()=>settingsStore.settings?.system?.default_export_format || 'xlsx');
const activeFilters = computed(() => Object.fromEntries((active.value?.filters || []).map(key => [key, filters[key]]).filter(([,value]) => value !== '' && value != null && value !== false)));
const options = { role:[['','Semua role'],['1','Admin'],['2','Siswa'],['3','Tutor']],status:[['','Semua status'],['true','Aktif'],['false','Nonaktif']],subtest:[['','Semua subtes'],...subjectCodes.map(x=>[x,x])],difficulty:[['','Semua kesulitan'],['easy','Mudah'],['medium','Sedang'],['hard','Sulit']],statusQuestion:[['','Semua status'],...['draft','review','active','rejected'].map(x=>[x,x])] };
const filterLabels={ role:'Role',status:'Status',province:'Provinsi',campus_id:'ID kampus',prodi_code:'Kode prodi',platform:'Platform',min_score:'Skor minimum',max_score:'Skor maksimum',subtest:'Subtes',category:'Kategori',difficulty:'Kesulitan',date_from:'Dari tanggal',date_to:'Sampai tanggal',include_answers:'Sertakan jawaban dan pembahasan',search:'Cari di laporan' };
function request(path, options={}) { return $fetch(path,{baseURL:useRuntimeConfig().public.apiBase,headers:{Authorization:`Bearer ${auth.token}`},...options}); }
async function loadCampuses() { try { const result=await request('/kampus',{query:{limit:500}}); campuses.value=result.data || []; } catch { campuses.value=[]; } }
async function loadPrograms(id) { programs.value=[]; if (!id) return; try { const result=await request(`/admin/campuses/${id}/prodi`,{query:{limit:500}}); programs.value=result.data || []; } catch { programs.value=[]; } }
function select(id) { selected.value=id; error.value=''; for (const key of Object.keys(filters)) filters[key]=key==='include_answers'?false:''; preview.value={rows:[],columns:[],total:0,available:true}; link.write(); loadPreview(); }
let previewRequest=0
async function loadPreview() { if (!selected.value) return; const ticket=++previewRequest; loading.value=true; error.value=''; try { const response=(await request(`/admin/reports/${selected.value}/preview`,{query:activeFilters.value})).data; if(ticket===previewRequest)preview.value=response; } catch(e) { if(ticket===previewRequest)error.value=e?.data?.message || 'Gagal memuat preview laporan.'; } finally { if(ticket===previewRequest)loading.value=false; } }
async function loadRecent() { try { recent.value=(await request('/admin/reports/recent')).data || []; } catch { recent.value=[]; } }
function openExport() {
  exportError.value = '';
  downloadNotice.value = '';
  exportFormat.value = preferredFormat.value === 'csv' ? 'csv' : 'xlsx';
  exportScope.value = Object.keys(activeFilters.value).length ? 'filtered' : 'all';
  exportOpen.value = true;
}
function closeExport() { if (!downloading.value) exportOpen.value = false; }
async function download() {
  if (downloading.value) return;
  const format = exportFormat.value;
  const type = selected.value;
  downloading.value = true;
  exportError.value = '';
  try {
    const query = new URLSearchParams(exportScope.value === 'filtered' ? activeFilters.value : {});
    const response = await fetch(`${useRuntimeConfig().public.apiBase}/admin/reports/${type}/export/${format}?${query}`, { headers: { Authorization: `Bearer ${auth.token}` } });
    if (!response.ok) { const payload=await response.json().catch(()=>null); throw new Error(payload?.message || 'Gagal mengekspor laporan.'); }
    const expected = format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (response.headers.get('content-type')?.split(';')[0].trim() !== expected) throw new Error('Server tidak mengirim format file yang diminta.');
    const blob = await response.blob();
    if (!blob.size || (format === 'xlsx' && await blob.slice(0, 2).text() !== 'PK')) throw new Error('File laporan tidak valid.');
    const filename = response.headers.get('content-disposition')?.match(/filename="([\w.-]+)"/)?.[1];
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename?.endsWith('.' + format) ? filename : `matriq-${type}-${day}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    exportOpen.value = false;
    downloadNotice.value = `Unduhan ${link.download} dimulai.`;
    await loadRecent();
  } catch(e) { exportError.value=e.message || 'Gagal mengekspor laporan.'; } finally { downloading.value=false; }
}
function display(value) { if (value == null) return '—'; if (typeof value==='boolean') return value?'Ya':'Tidak'; if (typeof value==='object') return JSON.stringify(value); return String(value); }
const names={campus_id:'campus',prodi_code:'program',date_from:'from',date_to:'to',subtest:'subject'}
const codecs={campus_id:listId,role:listChoice(['1','2','3']),date_from:listDate,date_to:listDate,subtest:listSubject(),difficulty:listChoice(['easy','medium','hard']),min_score:['',v=>/^\d{1,4}$/.test(v)?v:''],max_score:['',v=>/^\d{1,4}$/.test(v)?v:'']}
const keys=Object.keys(filters).filter(k=>k!=='include_answers')
const name=k=>names[k]||k
const link=useListQuery({
  type:['',v=>types.value.some(t=>t.id===v)?v:''],
  ...Object.fromEntries(keys.map(k=>[name(k),codecs[k]||listText]))
},()=>({type:selected.value,...Object.fromEntries(keys.map(k=>[name(k),filters[k]]))}),s=>{
  restoreReport(s)
  loadPreview()
},{normalize:s=>{
  const type=types.value.find(t=>t.id===s.type)||types.value[0]
  for(const k of keys)if(!type?.filters?.includes(k))s[name(k)]=''
  if(!s.campus)s.program=''
  return s
}})
function restoreReport(s){
  selected.value=s.type||types.value[0]?.id||''
  filters.include_answers=false
  for(const k of keys)filters[k]=s[name(k)]
  loadPrograms(filters.campus_id)
}
watch(()=>filters.campus_id,id=>{if(ready.value&&String(route.query.campus||'')!==String(id)){filters.prodi_code='';loadPrograms(id)}},{flush:'sync'})
let timer
watch(()=>keys.map(k=>filters[k]),()=>{
  clearTimeout(timer)
  timer=setTimeout(()=>link.write(true),300)
})
onBeforeUnmount(()=>clearTimeout(timer))
onMounted(async () => {
  auth.initializeAuth(); if (!auth.token) return navigateTo('/login');
  const user=await auth.fetchCurrentUser(); if (Number(user?.role)!==1 || !canAccessPage(user?.role,'reports.read')) return navigateTo('/dashboard');
  ready.value=true;
  try { types.value=(await request('/admin/reports/types')).data || []; restoreReport(link.init()); await Promise.all([loadPreview(),loadRecent(),loadCampuses(),settingsStore.fetchSettings()]); }
  catch(e) { error.value=e?.data?.message || 'Gagal memuat daftar laporan.'; }
});
</script>

<template>
  <div class="mx-auto w-full max-w-[1700px] min-w-0 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
    <template v-if="ready && Number(auth.user?.role)===1">
      <PageHero class="mb-5" title="Laporan dan Ekspor" description="Atur cakupan, tinjau data, lalu unduh laporan MatrIQ." mascot="tingkat" />
      <p v-if="error" role="alert" class="mb-4 rounded-2xl border border-danger-rose bg-surface-white p-3 text-danger-rose">{{ error }}</p>
      <section aria-label="Jenis laporan" class="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button v-for="type in types" :key="type.id" type="button" :aria-pressed="selected===type.id" :class="[card,'text-left transition hover:border-primary-container',selected===type.id?'border-primary-container ring-1 ring-primary-container':'']" @click="select(type.id)">
          <div class="mb-3 flex items-center justify-between"><span class="flex h-10 w-10 items-center justify-center rounded-2xl bg-pale-blue text-primary-container"><component :is="icons[type.id] || FileDown" class="h-5 w-5"/></span><span class="text-xs text-on-surface-variant">{{ Number(type.total).toLocaleString('id-ID') }} data</span></div>
          <h2 class="font-title-md text-title-md text-on-surface">{{ type.label }}</h2><p class="mt-1 text-xs text-on-surface-variant">{{ type.description }}</p>
        </button>
      </section>
      <section v-if="active" :class="[card,'mb-6']" aria-label="Konfigurasi laporan"><div class="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 class="font-title-md text-title-md text-on-surface">Filter {{ active.label }}</h2><p class="text-xs text-on-surface-variant">Filter yang sama dipakai untuk preview dan berkas ekspor.</p></div><button type="button" class="inline-flex items-center gap-2 rounded-2xl border border-primary-container px-4 py-2 text-sm text-primary-container hover:bg-pale-blue" :disabled="loading" @click="loadPreview"><Search class="h-4 w-4"/>Terapkan Filter</button></div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"><label v-for="key in active.filters.filter(x=>x!=='include_answers')" :key="key" class="block min-w-0"><span class="mb-1 block text-xs text-on-surface-variant">{{ filterLabels[key] }}</span><select v-app-select v-if="key==='role'||key==='status'||key==='subtest'||key==='difficulty'" v-model="filters[key]" :class="input"><option v-for="option in (key==='status'&&['questions','moderation'].includes(selected)?options.statusQuestion:options[key])" :key="option[0]" :value="option[0]">{{ option[1] }}</option></select><select v-app-select v-else-if="key==='campus_id'" v-model="filters.campus_id" :class="input"><option value="">Semua kampus</option><option v-for="campus in campuses" :key="campus.id" :value="campus.id">{{ campus.nama }}</option></select><select v-app-select v-else-if="key==='prodi_code'" v-model="filters.prodi_code" :class="input" :disabled="!filters.campus_id"><option value="">Semua prodi</option><option v-for="program in programs" :key="program.kode_snbt" :value="program.kode_snbt">{{ program.nama }}</option></select><input v-else v-model="filters[key]" :type="key.startsWith('date_')?'date':['min_score','max_score'].includes(key)?'number':'text'" :class="input" :placeholder="filterLabels[key]"/></label></div>
        <label v-if="active.filters.includes('include_answers')" class="mt-4 inline-flex items-center gap-2 text-sm text-on-surface"><input v-model="filters.include_answers" type="checkbox"/>{{ filterLabels.include_answers }}</label>
      </section>
      <section v-if="active" :class="[card,'mb-6']" aria-label="Pratinjau laporan"><div class="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 class="font-title-md text-title-md text-on-surface">Preview {{ active.label }}</h2><MatriqLoader v-if="loading" size="small" label="Memuat pratinjau laporan" /><p v-else class="text-xs text-on-surface-variant">{{ `${Number(preview.total).toLocaleString('id-ID')} baris ditemukan · menampilkan maksimal 20` }}</p></div><button type="button" class="learning-action" :disabled="loading || downloading || active.available === false" @click="openExport"><FileDown class="size-4"/>Ekspor data</button></div>
        <p v-if="preview.notice" class="rounded-2xl bg-pale-blue p-4 text-sm text-primary-container">{{ preview.notice }}</p><div v-else-if="!loading && !preview.rows.length" class="rounded-2xl bg-surface-container-low p-6 text-center text-sm text-on-surface-variant">Tidak ada data untuk filter ini.</div><div v-else class="max-w-full overflow-x-auto"><table class="min-w-full whitespace-nowrap text-left text-xs"><thead class="bg-pale-blue text-primary-container"><tr><th v-for="column in preview.columns" :key="column" class="px-3 py-2 font-semibold">{{ column.replaceAll('_',' ') }}</th></tr></thead><tbody><tr v-for="(row,index) in preview.rows" :key="index" class="border-t border-soft-blue"><td v-for="column in preview.columns" :key="column" class="max-w-[240px] truncate px-3 py-2 text-on-surface" :data-tip="display(row[column])">{{ display(row[column]) }}</td></tr></tbody></table></div>
      </section>
      <p v-if="downloadNotice" role="status" class="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{{ downloadNotice }}</p>
      <section :class="card" aria-label="Riwayat ekspor"><div class="mb-3 flex items-center justify-between"><h2 class="font-title-md text-title-md text-on-surface">Ekspor Terakhir</h2><button type="button" class="text-primary-container" aria-label="Muat ulang riwayat" @click="loadRecent"><RefreshCw class="h-4 w-4"/></button></div><p v-if="!recent.length" class="text-sm text-on-surface-variant">Belum ada ekspor.</p><div v-else class="space-y-2"><div v-for="(item,index) in recent" :key="index" class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-container-low px-4 py-3 text-sm"><span>{{ types.find(t=>t.id===item.report_type)?.label || item.report_type }} · {{ item.format.toUpperCase() }} · {{ item.total_rows }} baris</span><span class="text-xs text-on-surface-variant">{{ new Date(item.created_at).toLocaleString('id-ID') }}</span></div></div></section>
      <Teleport to="body">
        <Transition name="app-dialog">
          <div v-if="exportOpen" class="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-3" @click.self="closeExport">
            <form v-app-modal="closeExport" role="dialog" aria-modal="true" aria-labelledby="export-title" :aria-busy="downloading" class="app-dialog-frame w-full max-w-lg rounded-3xl bg-white shadow-2xl" @submit.prevent="download">
              <header><h2 id="export-title" class="font-extrabold text-blue-900">Ekspor {{ active?.label }}</h2><p class="mt-1 text-sm text-slate-600">Pilih format dan cakupan laporan.</p></header>
              <div class="app-dialog-body space-y-4">
                <fieldset :disabled="downloading" class="space-y-2"><legend class="text-sm font-bold">Format file</legend>
                  <label v-for="option in [{value:'csv',label:'CSV',icon:FileDown},{value:'xlsx',label:'Excel (.xlsx)',icon:FileSpreadsheet}]" :key="option.value" class="flex items-center gap-2 rounded-xl border border-blue-100 p-3 text-sm">
                    <input v-model="exportFormat" type="radio" :value="option.value" name="report-format"><component :is="option.icon" class="size-4 text-blue-700" aria-hidden="true">{{ option.label }}</component><span>{{ option.label }}</span>
                  </label>
                </fieldset>
                <fieldset :disabled="downloading" class="space-y-2 text-sm"><legend class="font-bold">Cakupan</legend>
                  <label class="flex items-center gap-2"><input v-model="exportScope" type="radio" value="all" name="report-scope">Semua data yang dapat diakses</label>
                  <label class="flex items-center gap-2"><input v-model="exportScope" type="radio" value="filtered" name="report-scope">Sesuai filter aktif</label>
                </fieldset>
                <ul v-if="exportScope === 'filtered'" class="flex flex-wrap gap-2" aria-label="Filter ekspor">
                  <li v-for="(value, key) in activeFilters" :key="key" class="learning-chip">{{ filterLabels[key] }} · {{ display(value) }}</li>
                  <li v-if="!Object.keys(activeFilters).length" class="text-sm text-slate-600">Belum ada filter aktif.</li>
                </ul>
                <p v-if="exportError" role="alert" class="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{{ exportError }}</p>
              </div>
              <footer><button type="button" class="learning-action learning-action--quiet" :disabled="downloading" @click="closeExport">Batal</button><button class="learning-action" type="submit" :disabled="downloading"><MatriqLoader v-if="downloading" size="small" label="Menyiapkan laporan"/><template v-else><FileDown class="size-4"/>Unduh laporan</template></button></footer>
            </form>
          </div>
        </Transition>
      </Teleport>
    </template>
  </div>
</template>
