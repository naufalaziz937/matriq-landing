<script setup>
import { computed, ref, watch } from 'vue';
import { Settings, Headphones, CalendarDays, Wrench, Megaphone, SlidersHorizontal, Server, Search } from 'lucide-vue-next';
import PageHero from '~/components/learning/PageHero.vue';
import { sections } from '~/utils/settingsPreviewFields';
import LearningReport from '~/components/learning/LearningReport.vue'
import { useAdminSettingsStore } from '~/stores/api/adminSettings';
import { useSupportSettingsStore } from '~/stores/api/supportSettings';
import MediaLibrary from './MediaLibrary.vue';
import BrandingUpload from './BrandingUpload.vue';
import SupportDial from '../layout/SupportDial.vue';
import SupportEditor from './SupportEditor.vue';
import { destination } from '~/utils/supportChannels';
const clone = obj => JSON.parse(JSON.stringify(obj));

const props = defineProps({ configured: Object, system: Object, settingsKeys:Array });
const store = useAdminSettingsStore();
const publicSettings = useSupportSettingsStore();
const { $appDialog } = useNuxtApp();
const icons = { Settings, Headphones, CalendarDays, Wrench, Megaphone, SlidersHorizontal, Server };
const defaults = () => Object.fromEntries(sections.map(section => [section.id, Object.fromEntries(section.fields.map(field => [field.key, field.value]))]));
const draft = ref(defaults());
const baseline = ref(defaults());
const touched = new Set();
const announcementId = ref('');
const announcementItems = computed(() => props.configured?.system?.announcement_items || []);
function openAnnouncement(id) {
  announcementId.value = id;
  const item = announcementItems.value.find(item => item.id === id);
  const next = defaults().announcement;
  if (item) for (const key of Object.keys(next)) next[key] = item[key];
  draft.value.announcement = { ...next };
  baseline.value.announcement = { ...next };
  dismissed.value = false;
}
async function changeAnnouncement(event) {
  const id = event.target.value;
  if (dirty('announcement') && !(await $appDialog.confirm({title:'Ganti pengumuman?',message:'Draf pengumuman saat ini akan dibatalkan.',type:'warning',confirmText:'Ganti pengumuman'}))) {
    event.target.value = announcementId.value;
    return;
  }
  openAnnouncement(id);
}
const applied = ref({});
const tab = ref('general');
const search = ref('');
const preview=defineModel('preview',{default:true})
const settingsTab=defineModel('settingsTab',{default:'general'})
const settingsView=computed({
 get:()=>preview.value?'':settingsTab.value,
 set:key=>{preview.value=!key;if(key)settingsTab.value=key}
})
const filters = reactive({search:'',status:'',category:'',page:1,media:''})
useBoundFilters({
  view:[listChoice(props.settingsKeys),settingsView],
  tab:[listChoice(sections.map(s=>s.id),'general'),tab],
  section:[listText,search],
  search:[listText,toRef(filters,'search')],category:[listText,toRef(filters,'category')],
  status:[listChoice(['published','draft']),toRef(filters,'status')],
  media:[listChoice(['open']),toRef(filters,'media')],page:[listNumber(),toRef(filters,'page')]
},undefined,{
  before:key=>{if(key==='tab')Object.assign(filters,{search:'',status:'',category:'',page:1,media:''})},
  normalize:s=>{
    if(s.tab!=='support'){s.category='';s.status=''}
    if(s.tab!=='general')s.media=''
    if(!s.media){s.page=1;if(s.tab!=='support')s.search=''}
    return s
  }
})
async function applyAnnouncements(action,rows){
  if(saving.value||dirty('announcement'))throw Error('Simpan atau batalkan draf pengumuman terlebih dahulu.')
  const ids=new Set(rows.map(row=>row.id))
  const items=announcementItems.value.flatMap(item=>!ids.has(item.id)?[item]:action==='delete'?[]:[{...item,enabled:action==='active'}])
  saving.value=true
  try{
    const response=await store.request('/admin/settings',{method:'PUT',body:{system:{announcement_items:items}}})
    store.original=structuredClone(response.data)
    store.settings=structuredClone(response.data)
    openAnnouncement('')
    notice.value='Pengumuman diperbarui.'
    void publicSettings.fetchOnce(true)
    return true
  }finally{saving.value=false}
}
const notice = ref('');
const error = ref('');
const saving = ref(false);
const files = shallowReactive({});
const imagePreviews = reactive({});
function setImage(key,file) {
  if (imagePreviews[key]) URL.revokeObjectURL(imagePreviews[key]);
  files[key] = file;
  imagePreviews[key] = file ? URL.createObjectURL(file) : '';
  if (!file) draft.value.general[key] = '';
}
onUnmounted(() => Object.values(imagePreviews).forEach(value => value && URL.revokeObjectURL(value)));
const example = ref('Sekarang');
const dismissed = ref(false);
const input = 'block w-full min-w-0 rounded-xl border border-soft-blue bg-white px-3 py-2 text-sm';
const panel = 'min-w-0 rounded-3xl border border-soft-blue bg-white p-4 shadow-sm sm:p-5';
const button = 'rounded-xl border border-soft-blue bg-white px-3 py-2 text-sm font-semibold text-blue-800';

watch(() => props.configured, data => {
  if (!data?.general) return;
  for (const {id, fields} of sections) {
    if (id === 'announcement') continue;
    for (const {key, setting} of fields) {
      const [category, name] = setting.split('.');
      let value = data[category]?.[name];
      if (name === 'support_faq' && Array.isArray(value)) value = value.map(item=>({roles:[2,3],...item}));
      if (value === undefined) continue;
      if (!touched.has(id) || JSON.stringify(draft.value[id][key]) === JSON.stringify(baseline.value[id][key])) draft.value[id][key] = clone(value);
      baseline.value[id][key] = clone(value);
    }
  }
}, { immediate: true });

const current = computed(() => sections.find(section => section.id === tab.value));
const values = computed(() => draft.value[tab.value]);
const dirty = id => JSON.stringify(draft.value[id]) !== JSON.stringify(baseline.value[id]) || (id === 'general' && Object.values(files).some(Boolean));
const matches = (text) => text.toLowerCase().includes(search.value.trim().toLowerCase());
const visible = computed(() => sections.filter(section => matches(section.label) || section.fields.some(field => matches(field.label + ' ' + field.help))));
const fields = computed(() => current.value.fields.filter(field => field.type !== 'editor' && (matches(current.value.label) || matches(field.label + ' ' + field.help))));
watch(visible, list => {
  if (list.length && !list.some(section => section.id === tab.value)) tab.value = list[0].id;
});
watch(tab, () => { notice.value = ''; error.value = ''; example.value = 'Sekarang'; });
watch(() => draft.value.announcement, () => { dismissed.value = false; }, { deep: true });
function setValue(field, event) {
  touched.add(tab.value);
  const target = event.target;
  values.value[field.key] = field.type === 'boolean' ? target.checked : field.type === 'number' && target.value !== '' ? target.valueAsNumber : target.value;
}
function reset() {
  if (tab.value === 'general') for (const key of Object.keys(files)) setImage(key,null);
  draft.value[tab.value] = clone(baseline.value[tab.value]);
  notice.value = 'Draf dikembalikan ke pengaturan tersimpan.';
  error.value = '';
}
async function apply() {
  const id = tab.value;
  if (saving.value || (!dirty(id) && id !== 'announcement')) return;
  if (id === 'support') {
    const categories=values.value.categories;
    if(categories.some(c=>!c.trim()) || new Set(categories.map(c=>c.toLowerCase())).size!==categories.length){
      error.value='Isi nama yang berbeda untuk setiap kategori.';
      return;
    }
    if(values.value.faq.some(f=>!f.question.trim()||!f.answer.trim()||!f.roles.length||!categories.includes(f.category))){
      error.value='Lengkapi pertanyaan, jawaban, kategori, dan pembaca FAQ. Periksa juga draf yang tersembunyi oleh filter.';
      return;
    }
    const invalid = values.value.channels.findIndex(c => (c.enabled || c.target) && !destination(c));
    if (invalid >= 0) {
      error.value = 'Periksa tujuan kanal nomor ' + (invalid + 1) + '.';
      return;
    }
    const page = values.value.channels.findIndex(c => c.pages.some(p => !/^\/[a-zA-Z0-9/_-]{0,127}$/.test(p)));
    if (page >= 0) {
      error.value = 'Alamat halaman kanal nomor ' + (page + 1) + ' harus berupa jalur seperti /dashboard.';
      return;
    }
  }
  const value = { ...draft.value[id] };
  const prior = { ...baseline.value[id] };
  if ((id === 'maintenance' || id === 'features') && !(await $appDialog.confirm({
    title: 'Simpan perubahan akses?', message: id === 'maintenance' ? 'Perubahan dapat membatasi akses ' + value.audience + '. Admin tetap dapat mengakses pengaturan.' : 'Perubahan dapat membatasi akses Practice atau pendaftaran akun baru.',
    type: 'warning', confirmText: 'Simpan perubahan akses',
  }))) return;
  const changes = {};
  let savedAnnouncementId = '';
  if (id === 'announcement') {
    savedAnnouncementId = announcementId.value || crypto.randomUUID();
    changes.system = {announcement_items:[...announcementItems.value.filter(item => item.id !== savedAnnouncementId), {id:savedAnnouncementId,...value}]};
  }
  for (const {key, setting} of sections.find(section => section.id === id).fields) {
    if (id === 'announcement') break;
    if (value[key] === prior[key]) continue;
    const [category, name] = setting.split('.');
    (changes[category] ||= {})[name] = value[key];
  }
  saving.value = true;
  error.value = '';
  notice.value = '';
  try {
    if (id === 'general') for (const [key,file] of Object.entries(files)) {
      if (!file) continue;
      const body = new FormData();
      body.append('image',file);
      const upload = await store.request('/admin/settings/branding/' + key, {method:'POST',body});
      (changes.general ||= {})['app_' + key] = upload.data.url;
    }
    const response = await store.request('/admin/settings', {method:'PUT',body:changes});
    store.settings = structuredClone(response.data);
    store.original = structuredClone(response.data);
    if(id==='support') touched.delete(id);
    if (id === 'announcement') {
      announcementId.value = savedAnnouncementId;
      baseline.value.announcement = { ...value };
    }
    if (id === 'general') for (const key of Object.keys(files)) {
      setImage(key,null);
      draft.value.general[key] = response.data.general['app_' + key];
    }
    applied.value[id] = new Intl.DateTimeFormat('id-ID', { timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date());
    notice.value = 'Pengaturan berhasil disimpan.';
    void publicSettings.fetchOnce(true);
  } catch (failure) {
    error.value = failure?.data?.message || 'Pengaturan gagal disimpan.';
  } finally { saving.value = false; }
}
async function deleteAnnouncement() {
  const id = announcementId.value;
  if (!id || saving.value || !(await $appDialog.confirm({title:'Hapus pengumuman?',message:'Pengumuman akan dihapus dari aplikasi.',type:'warning',confirmText:'Hapus pengumuman'}))) return;
  saving.value = true;
  error.value = '';
  try {
    const response = await store.request('/admin/settings',{method:'PUT',body:{system:{announcement_items:announcementItems.value.filter(item => item.id !== id)}}});
    store.original = structuredClone(response.data);
    store.settings = structuredClone(response.data);
    openAnnouncement('');
    notice.value = 'Pengumuman dihapus.';
    void publicSettings.fetchOnce(true);
  } catch (failure) {
    error.value = failure?.data?.message || 'Pengumuman gagal dihapus.';
  } finally { saving.value = false; }
}
onBeforeRouteLeave(async () => {
  if (!sections.some(section => dirty(section.id))) return true;
  return $appDialog.confirm({title:'Tinggalkan draf?', message:'Perubahan yang belum disimpan akan hilang.',type:'warning',confirmText:'Tinggalkan halaman'});
});
const date = (value) => value ? Date.parse(value.length === 10 ? value + 'T00:00:00+07:00' : value + ':00+07:00') : NaN;
const today = () => date(new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Jakarta' }).format(new Date()));
const daysUntil = computed(() => {
  const start = date(values.value.exam);
  if (!Number.isFinite(start)) return null;
  return Math.max(0, Math.ceil((start - today()) / 86400000));
});
const academicState = computed(() => {
  if (daysUntil.value === null) return 'Belum dijadwalkan';
  if (example.value !== 'Sekarang') return example.value;
  const end = date(values.value.end || values.value.exam);
  return today() > end ? 'Sesudah' : daysUntil.value ? 'Sebelum' : 'Hari ujian';
});
const url = value => typeof value === 'string' && value.startsWith('https://') ? value : '';
const statusLabels = { api:'API', database:'Database', cloudinary:'Cloudinary', environment:'Environment', version:'Versi' };
</script>

<template>
  <PageHero title="Application Control Center" description="Tinjau konfigurasi MatrIQ dan coba dampaknya melalui preview." />
  <p class="my-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-950">Preview mengikuti draf. Aplikasi memakai konfigurasi terakhir yang disimpan.</p>
  <div class="grid min-w-0 gap-4 lg:grid-cols-[210px_minmax(0,1fr)]">
    <aside :class="panel" class="self-start">
      <label class="block text-sm font-semibold" for="settings-search">Cari pengaturan</label>
      <div class="relative mt-2 mb-3">
        <Search class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
        <input id="settings-search" v-model="search" type="search" :class="input" class="pl-9" placeholder="Mis. UTBK">
      </div>
      <nav aria-label="Kategori Control Center" class="flex flex-wrap gap-1 lg:flex-col">
        <button v-for="section in visible" :key="section.id" type="button" :aria-current="section.id === tab ? 'true' : undefined" :class="section.id === tab ? 'bg-blue-100 text-blue-900' : 'text-slate-700 hover:bg-slate-50'" class="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold" @click="tab = section.id">
          <component :is="icons[section.icon]" class="h-4 w-4 shrink-0" /> {{ section.label }}
          <span v-if="dirty(section.id)" class="text-orange-700" aria-label="Draf berubah">●</span>
        </button>
      </nav>
    </aside>

    <p v-if="!visible.length" :class="panel" role="status">Tidak ada pengaturan yang cocok.</p>
    <section v-else :class="panel">
      <h2 class="text-xl font-bold text-blue-950">{{ current.label }}</h2>
      <BulkLocal v-if="tab==='announcement'" resource="pengumuman" :rows="announcementItems" :actions="['active','draft','export','delete']" :disabled="saving" :apply="applyAnnouncements"/>
      <div v-if="tab === 'announcement'" class="mt-3 flex flex-wrap items-end gap-2">
        <div class="w-full max-w-xs">
          <label for="announcement-editor" class="text-sm font-semibold">Pengumuman tersimpan</label>
          <select id="announcement-editor" v-app-select :class="input" :value="announcementId" :disabled="saving" @change="changeAnnouncement">
            <option value="">+ Buat pengumuman</option>
            <option v-for="item in announcementItems" :key="item.id" :value="item.id">{{ item.title }} · {{ !item.enabled ? 'Draf' : date(item.end) <= Date.now() ? 'Kedaluwarsa' : date(item.start) > Date.now() ? 'Terjadwal' : 'Aktif' }}</option>
          </select>
        </div>
        <button v-if="announcementId" type="button" :class="button" class="text-rose-700" :disabled="saving" @click="deleteAnnouncement">Hapus pengumuman</button>
      </div>
      <p v-if="applied[tab]" class="mt-1 text-xs text-slate-600">Preview diperbarui pukul {{ applied[tab] }} WIB.</p>
      <template v-if="tab === 'system'">
        <dl class="mt-4 grid gap-2 sm:grid-cols-2">
          <div v-for="(label, key) in statusLabels" :key="key" class="rounded-xl bg-slate-50 p-3 text-sm">
            <dt>{{ label }}</dt><dd class="font-semibold">{{ system?.[key] ?? 'Belum tersedia' }}</dd>
          </div>
        </dl>
        <p class="mt-3 text-sm text-slate-600">Status Cloudinary menunjukkan ketersediaan konfigurasi.</p>
      </template>
      <form v-else class="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]" @submit.prevent="apply">
        <div class="grid min-w-0 content-start gap-3 sm:grid-cols-2">
          <div v-for="field in fields" :key="tab + field.key" class="min-w-0 rounded-xl border border-soft-blue p-3" :class="field.type === 'textarea' ? 'sm:col-span-2' : ''">
            <label v-if="field.type !== 'upload'" :for="'preview-' + field.key" class="block text-sm font-semibold">{{ field.label }}</label>
            <p v-if="field.type !== 'upload'" :id="'hint-' + field.key" class="mt-1 mb-2 text-xs text-slate-600">{{ field.help }}</p>
            <BrandingUpload v-if="field.type === 'upload'" :kind="field.key" :label="field.label" :current="values[field.key]" :file="files[field.key]" @choose="file => setImage(field.key,file)" @reset="setImage(field.key,null)" />
            <label v-else-if="field.type === 'boolean'" class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input :id="'preview-' + field.key" :checked="values[field.key]" :aria-describedby="'hint-' + field.key" role="switch" type="checkbox" class="peer sr-only" @change="setValue(field, $event)">
              <span aria-hidden="true" class="relative h-6 w-11 rounded-full bg-slate-400 transition after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:bg-blue-700 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700 peer-focus-visible:ring-offset-2" />
              {{ values[field.key] ? 'Aktif' : 'Nonaktif' }}
            </label>
            <select v-else-if="field.type === 'select'" :id="'preview-' + field.key" v-app-select v-model="values[field.key]" :aria-describedby="'hint-' + field.key" :class="input" @change="touched.add(tab)">
              <option v-for="option in field.options" :key="option">{{ option }}</option>
            </select>
            <textarea v-else-if="field.type === 'textarea'" :id="'preview-' + field.key" :value="values[field.key]" :aria-describedby="'hint-' + field.key" :class="input" rows="3" @input="setValue(field,$event)" />
            <input v-else :id="'preview-' + field.key" :type="field.type" :value="values[field.key]" :aria-describedby="'hint-' + field.key" :class="input" @input="setValue(field,$event)">
          </div>
          <SupportEditor :filters="filters" v-if="tab==='support'" :draft="values" :disabled="saving" @change="touched.add('support')" />
        </div>

        <aside class="min-w-0 self-start break-words rounded-2xl border border-soft-blue bg-blue-50/70 p-4" :class="{'xl:sticky xl:top-24':tab==='support'}">
          <h3 class="font-semibold text-blue-950">Preview langsung</h3>
          <div v-if="tab === 'general'" class="mt-3 rounded-xl bg-white p-3">
            <div class="flex items-center gap-2 border-b border-soft-blue pb-2 text-xs">
              <img :src="imagePreviews.favicon || url(values.favicon) || '/favicon.ico'" alt="Favicon" class="h-4 w-4 object-contain" referrerpolicy="no-referrer" /> {{ values.name }}
            </div>
            <img :src="imagePreviews.logo || url(values.logo) || '/mascot/logo-teks.svg'" alt="Logo" class="mt-3 max-h-16 max-w-full object-contain" referrerpolicy="no-referrer" />
            <img v-if="imagePreviews.banner || url(values.banner)" :src="imagePreviews.banner || url(values.banner)" alt="Banner" class="mt-3 max-h-32 w-full rounded-xl object-contain" />
            <p class="mt-2 font-bold">{{ values.name }}</p><p class="text-sm">{{ values.tagline }}</p>
          </div>
          <div v-else-if="tab === 'support'" class="mt-3">
            <SupportDial v-if="values.enabled" preview :items="values.channels.filter(c=>c.kind!=='FAQ'||values.faqEnabled)" :faq="values.faq" :name="values.name"/>
            <p v-else>Tombol bantuan dinonaktifkan.</p>
          </div>
          <LearningReport v-else-if="tab==='intelligence'" :config="values"/>
          <div v-else-if="tab === 'academic'" class="mt-3 grid gap-2 text-sm">
            <div class="flex flex-wrap gap-2"><button v-for="state in ['Sekarang','Sebelum','Hari ujian','Sesudah']" :key="state" type="button" :class="[button, example === state ? 'ring-2 ring-blue-700' : '']" :aria-pressed="example === state" @click="example = state">{{ state }}</button></div>
            <div v-if="values.enabled" class="rounded-xl bg-white p-3">
              <img src="/mascot/belajar.svg" alt="" class="mb-1 h-14 w-14" />
              <p class="font-bold">{{ values.period }} {{ values.year }}</p>
              <p>{{ academicState === 'Sebelum' ? (example === 'Sebelum' ? 'Simulasi sebelum ujian' : daysUntil + ' hari menuju ujian') : academicState }}</p>
              <p v-if="values.exam">{{ values.exam }} WIB</p>
              <p>{{ academicState === 'Sesudah' ? values.after : academicState === 'Hari ujian' ? 'Hari pelaksanaan UTBK.' : academicState === 'Sebelum' ? values.before : 'Masukkan tanggal resmi untuk melihat countdown.' }}</p>
            </div>
            <p v-else>Countdown disembunyikan.</p>
          </div>
          <div v-else-if="tab === 'maintenance'" class="mt-3 space-y-2 text-sm">
            <p class="rounded-xl bg-orange-100 p-2 text-orange-950">Simulasi · {{ values.enabled ? 'Aktif' : 'Nonaktif' }} · Admin tetap memiliki akses.</p>
            <div class="rounded-xl bg-white p-3">
              <div class="flex items-center gap-2"><Wrench class="h-5 w-5 text-orange-700" /><p class="font-bold">{{ values.title }}</p></div>
              <p class="mt-2">{{ values.message }}</p>
              <p>{{ values.audience }} · {{ values.mode === 'Langsung' ? 'Langsung' : (values.start || 'Belum dijadwalkan') }}</p>
              <p v-if="values.countdown && values.end">Estimasi {{ values.end.replace('T',' ') }} WIB · {{ Math.max(0, Math.ceil((date(values.end) - Date.now()) / 3600000)) }} jam tersisa</p>
              <p v-if="values.support && draft.support.enabled" class="mt-2 font-semibold text-blue-800">{{ draft.support.name }}</p>
            </div>
          </div>
          <div v-else-if="tab === 'announcement'" class="mt-3 grid gap-2 text-sm">
            <p>{{ values.enabled ? 'Publikasi disimulasikan' : 'Draf' }} · {{ values.audience }} · {{ values.placement }}</p>
            <p v-if="values.start || values.end">{{ values.start || 'Mulai sekarang' }} — {{ values.end || 'Tanpa akhir' }} WIB</p>
            <div v-if="!dismissed" class="rounded-xl p-3" :class="['Penting','Peringatan','Maintenance'].includes(values.kind) ? 'bg-orange-100' : 'bg-white'">
              <p class="text-xs font-semibold">{{ values.kind }}</p><p class="font-bold">{{ values.title }}</p><p>{{ values.message }}</p>
              <span v-if="values.cta && url(values.url)" class="mt-2 block font-semibold text-blue-800">{{ values.cta }} ↗</span>
              <button v-if="values.dismiss" type="button" :class="button" class="mt-2" @click="dismissed = true">Tutup pengumuman</button>
            </div>
            <button v-else type="button" :class="button" @click="dismissed = false">Tampilkan kembali</button>
          </div>
          <div v-else class="mt-2 text-sm">
            <p class="rounded-xl bg-amber-100 p-2">Perubahan ketersediaan perlu memeriksa sesi aktif dan fitur yang bergantung padanya.</p>
            <ul class="mt-2 space-y-1"><li v-for="field in current.fields.filter(item => item.type === 'boolean')" :key="field.key">{{ field.label }} · <strong>{{ values[field.key] ? 'Aktif' : 'Nonaktif' }}</strong></li></ul>
          </div>
        </aside>

        <footer class="flex min-w-0 flex-wrap items-center gap-2 border-t border-soft-blue pt-4 xl:col-span-2">
          <button type="submit" class="rounded-xl bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" :disabled="(!dirty(tab) && (tab !== 'announcement' || Boolean(announcementId))) || saving"><MatriqLoader v-if="saving" size="small" /><template v-else>Simpan perubahan</template></button>
          <button type="button" :class="button" class="disabled:opacity-50" :disabled="!dirty(tab) || saving" @click="reset">Batalkan perubahan</button>
          <p v-if="error" role="alert" class="text-sm font-semibold text-rose-700">{{ error }}</p>
          <p role="status" class="text-sm text-slate-700">{{ dirty(tab) ? 'Draf belum diterapkan.' : notice }}</p>
        </footer>
      </form>
      <MediaLibrary :filters="filters" v-if="tab === 'general'" />
    </section>
  </div>
</template>
