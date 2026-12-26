<script setup lang="ts">
import LipSelect from '~/components/question-bank/LipSelect.vue'

import { lipGroup, lipTopic } from '~/utils/lip'
import Answer from '~/components/practice/Answer.vue'
import RichText from '~/components/practice/RichText.vue'
import { subjectOptions } from '~/utils/curriculum'
import { reactive, ref, watch } from 'vue';
import { useQuestionDependenciesStore } from '~/stores/api/questionDependencies';
import { useQuestionBankStore } from '~/stores/api/questionBank';
import { Save } from 'lucide-vue-next';

const props = defineProps<{ initial?: Record<string, any> | null; categories?: Array<{ id: number | string; name: string }>; saving?: boolean; tutor?: boolean; defaultStatus?: 'draft' | 'active' }>();
const emit = defineEmits<{ (e: 'submit', payload: Record<string, any>): void }>();
const error = ref('');
const dependencies = useQuestionDependenciesStore();
const bank=useQuestionBankStore();
const group = ref('')
const hydrating = ref(false);
const subtests = subjectOptions;
const keys = ['A', 'B', 'C', 'D', 'E'];
const kind=ref('multiple_choice'),format=ref('text'),labels=ref('Benar|Salah'),rows=ref(3),sample=ref('')
const form = reactive({
  subtest: '', category_id: '' as string | number, difficulty: 'medium', difficulty_level: 2, question: '',
  options: keys.map((key) => ({ key, text: '' })),
  correct_answer: 'A', explanation: '', question_image_url:'', explanation_image_url:'', status: 'draft',
});

watch(() => props.initial, async (item) => {
  if (!item) return;
  hydrating.value = true;
  kind.value=item.question_type||'multiple_choice'
  labels.value=item.options?.[0]?.labels?.join('|')||'Benar|Salah'
  format.value=item.options?.[0]?.format||'text'
  rows.value=['matrix','multi'].includes(kind.value)?item.options.length:3
  form.subtest = item.subtest ?? '';
  const initialCategoryId = item.category_id ?? item.category_master?.id ?? '';
  form.difficulty = item.difficulty ?? 'medium';
  form.difficulty_level = Number(item.difficulty_level ?? ({ easy: 1, medium: 2, hard: 3 } as Record<string, number>)[item.difficulty] ?? 2);
  form.question = item.question ?? '';
  form.options = keys.map((key) => ({ key, text: item.options?.find((option: any) => option.key === key)?.text ?? '' }));
  form.correct_answer = item.correct_answer ?? 'A';
  form.explanation = item.explanation ?? '';
  form.question_image_url=item.question_image_url||'';form.explanation_image_url=item.explanation_image_url||'';
  form.status = ['active', 'draft', 'review'].includes(item.status) ? item.status : 'draft';
  const pending = dependencies.fetchCategories(form.subtest);
  const requestId = dependencies.categoryRequestId;
  await nextTick();
  hydrating.value = false;
  await pending;
  if (requestId !== dependencies.categoryRequestId || form.subtest !== item.subtest) return;
  group.value = item.subtest === 'LIP' ? lipGroup(item.category) : '';
  form.category_id = initialCategoryId || dependencies.categories.find((entry: any) => entry.subtest === form.subtest && entry.name === item.category)?.id || '';
}, { immediate: true });
watch(() => props.defaultStatus, value => { if (!props.initial && ['draft','active'].includes(value || '')) form.status=value || 'draft'; }, { immediate:true });
watch(() => form.subtest, async (code, previous) => {
  if (hydrating.value) return;
  if (previous !== code) { form.category_id = ''; group.value = ''; }
  await dependencies.fetchCategories(code);
});
watch(() => form.difficulty_level, (level) => { form.difficulty = level === 1 ? 'easy' : level === 2 ? 'medium' : 'hard'; });
const uploading = ref('')
async function uploadImage(event:Event,key:'question_image_url'|'explanation_image_url'){const input=event.target as HTMLInputElement,file=input.files?.[0];if(!file)return;if(file.size>5*1024*1024){error.value='Ukuran gambar maksimal 5 MB.';input.value='';return;}if(!['image/jpeg','image/png','image/webp'].includes(file.type)){error.value='Format gambar harus JPG, PNG, atau WEBP.';input.value='';return;}try{uploading.value=key;const result=await bank.uploadQuestionImage(file);form[key]=result.data.url;error.value='';}catch(e:any){error.value=e?.data?.message||'Gagal mengunggah gambar.';}finally{uploading.value=''}}

const choices=computed(()=>kind.value==='short'?[{format:format.value}]:form.options.slice(0,['matrix','multi'].includes(kind.value)?rows.value:5).map((o,i)=>({...o,...(kind.value==='matrix'&&!i?{labels:labels.value.split('|').map(v=>v.trim())}:{})})))
function submit() {
  error.value = '';
  if (form.question.trim().length < 5) error.value = 'Pertanyaan minimal 5 karakter.';
  else if (!form.category_id) error.value = 'Kategori wajib dipilih.';
  else if (kind.value!=="short"&&form.options.slice(0,kind.value==="matrix"?rows.value:5).some((option) => !option.text.trim())) error.value = 'Isi semua pilihan atau pernyataan sesuai jumlah yang dipilih.';
  else if (!form.explanation.trim()) error.value = 'Pembahasan wajib diisi.';
  if (error.value) return;
  emit('submit', {
    subtest: form.subtest, category: dependencies.categories.find((item: any) => Number(item.id) === Number(form.category_id))?.name || '', category_id: Number(form.category_id), difficulty: form.difficulty, difficulty_level: form.difficulty_level,
    question: form.question.trim(), question_type:kind.value,options:choices.value,
    correct_answer: form.correct_answer, explanation: form.explanation.trim(), question_image_url:form.question_image_url||null, explanation_image_url:form.explanation_image_url||null, status: props.tutor && !props.initial ? 'review' : form.status,
  });
}
</script>

<template>
  <form class="space-y-5 rounded-3xl border border-soft-blue bg-surface-white p-5 shadow-sm sm:p-6" @submit.prevent="submit">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label class="font-label-sm text-label-sm text-on-surface">Subtes
        <select v-app-select v-model="form.subtest" required class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm"><option value="" disabled>Pilih subtes</option><option v-for="item in subtests" :key="item.code" :value="item.code">{{ item.label }}</option></select>
      </label>
      <label class="font-label-sm text-label-sm text-on-surface">{{form.subtest==='LIP'?'Kelompok bacaan':'Kategori/Topik'}}
        <LipSelect v-if="form.subtest==='LIP'" :review="group==='UNCLASSIFIED'" v-model="group" class="mt-1" @update:model-value="form.category_id=''" />
        <span v-if="form.subtest==='LIP'" class="mt-3 block">Topik materi</span>
        <select v-app-select v-model="form.category_id" :aria-label="form.subtest==='LIP'?'Topik materi':'Kategori soal'" required :disabled="!form.subtest || (form.subtest==='LIP' && !group) || dependencies.isLoadingCategories" class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm disabled:opacity-60"><option value="" disabled>{{ !form.subtest ? 'Pilih subtes terlebih dahulu' : (dependencies.isLoadingCategories || dependencies.categories.length) ? 'Pilih kategori' : 'Belum ada kategori untuk subtes ini.' }}</option><option v-for="item in dependencies.categories.filter(c => form.subtest!=='LIP' || lipGroup(c.name)===group)" :key="item.id" :value="item.id">{{ form.subtest==='LIP'?lipTopic(item.name):item.name }}</option></select><MatriqLoader v-if="dependencies.isLoadingCategories" size="small" label="Memuat kategori" />
        <span v-if="dependencies.categoryError" class="mt-1 block text-xs text-danger-rose">{{ dependencies.categoryError }}</span>
      </label>
      <label class="font-label-sm text-label-sm text-on-surface">Tingkat Kesulitan
        <select v-app-select v-model.number="form.difficulty_level" class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm"><option :value="1">Fundamental</option><option :value="2">Intermediate</option><option :value="3">Advanced</option><option :value="4">Mastery</option></select>
      </label>
      <label v-if="!tutor" class="font-label-sm text-label-sm text-on-surface">Status
        <select v-app-select v-model="form.status" class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm"><option value="draft">Draft</option><option value="active">Aktif</option><option v-if="initial?.status === 'review'" value="review">Review</option></select>
      </label>
    </div>
    <label class="block font-label-sm text-label-sm text-on-surface">Pertanyaan
      <textarea v-model="form.question" required minlength="5" maxlength="10000" rows="5" placeholder="Tulis pertanyaan..." class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm" />
    </label>
    <label class="block font-label-sm text-label-sm text-on-surface">Gambar soal (opsional, JPG/PNG/WEBP maks. 5 MB)<AppFileField :disabled="!!uploading" :busy="!!uploading" accept="image/jpeg,image/png,image/webp" class="mt-1 block w-full text-sm" @change="uploadImage($event,'question_image_url')"/><span v-if="uploading==='question_image_url'" role="status"><progress /> Mengunggah gambar…</span><img v-if="form.question_image_url" :src="form.question_image_url" alt="Pratinjau gambar soal" class="mt-2 max-h-56 max-w-full rounded-xl object-contain"></label>
    <label class="block font-bold">Bentuk soal<select v-app-select v-model="kind" class="block w-full rounded-xl border p-3" @change="form.correct_answer=kind==='multiple_choice'?'A':'';sample=''">
<option value="multiple_choice">Pilihan ganda sederhana</option><option value="multi">Pilihan ganda majemuk</option><option value="matrix">Klasifikasi pernyataan</option><option value="short">Isian singkat</option></select></label>
<p class="text-sm">Gunakan $…$ untuk rumus LaTeX. Pisahkan bacaan dan pertanyaan dengan baris kosong.</p>
<fieldset v-if="kind==='multiple_choice'" class="space-y-3"><legend class="mb-2 font-label-md text-label-md text-on-surface">Pilihan Jawaban</legend>
      <label v-for="option in form.options" :key="option.key" class="flex items-center gap-3"><input v-model="form.correct_answer" type="radio" name="correct-answer" :value="option.key" :aria-label="`Jawaban benar ${option.key}`" class="h-4 w-4 accent-primary-container"><span class="w-5 shrink-0 font-label-sm text-label-sm text-on-surface">{{ option.key }}</span><input v-model="option.text" required maxlength="3000" :placeholder="`Pilihan ${option.key}`" class="min-w-0 flex-1 rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm"></label>
      <p class="font-caption text-caption text-on-surface-variant">Pilih lingkaran di samping jawaban yang benar.</p>
    </fieldset>
<div v-else-if="kind==='short'" class="grid gap-3">
<label>Format isian<select v-app-select v-model="format" class="w-full rounded-xl border p-3"><option value="integer">Bulat</option><option value="decimal">Desimal</option><option value="fraction">Pecahan atau desimal</option><option value="text">Teks bebas kapitalisasi</option><option value="exact">Teks persis</option></select></label>
<label>Kunci isian<input v-model="form.correct_answer" class="w-full rounded-xl border p-3" required></label></div>
<div v-else class="grid gap-3">
<label>{{kind==='matrix'?'Jumlah baris':'Jumlah pilihan'}}<select v-app-select v-model.number="rows" @change="form.correct_answer=''"><option v-for="n in [2,3,4,5]" :key="n">{{n}}</option></select></label>
<label v-if="kind==='matrix'">Label kolom, pisahkan dengan |<input v-model="labels" class="w-full rounded-xl border p-3" required></label>
<label v-for="o in form.options.slice(0,rows)" :key="o.key">{{kind==='matrix'?'Pernyataan':'Opsi'}} {{o.key}}<input v-model="o.text" required class="w-full rounded-xl border p-3"></label>
<strong>Tentukan kunci lengkap</strong>
<Answer v-model="form.correct_answer" :kind="kind" :options="choices"/>
</div>
<details><summary class="cursor-pointer font-bold">Pratinjau soal</summary><RichText :text="form.question"/><Answer v-model="sample" :kind="kind" :options="choices"/></details>
    <label class="block font-label-sm text-label-sm text-on-surface">Pembahasan
      <textarea v-model="form.explanation" required maxlength="10000" rows="5" placeholder="Jelaskan cara mendapatkan jawaban yang benar..." class="mt-1 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-body-sm text-body-sm" />
    </label>
    <label class="block font-label-sm text-label-sm text-on-surface">Gambar pembahasan (opsional, JPG/PNG/WEBP maks. 5 MB)<AppFileField :disabled="!!uploading" :busy="!!uploading" accept="image/jpeg,image/png,image/webp" class="mt-1 block w-full text-sm" @change="uploadImage($event,'explanation_image_url')"/><span v-if="uploading==='explanation_image_url'" role="status"><progress /> Mengunggah gambar…</span><img v-if="form.explanation_image_url" :src="form.explanation_image_url" alt="Pratinjau gambar pembahasan" class="mt-2 max-h-56 max-w-full rounded-xl object-contain"></label>
    <p v-if="error" role="alert" class="font-body-sm text-body-sm text-danger-rose">{{ error }}</p>
    <div class="flex justify-end"><button type="submit" :disabled="saving" class="inline-flex items-center gap-2 rounded-2xl bg-primary-container px-5 py-2.5 font-label-sm text-label-sm text-white hover:bg-brand-700 disabled:opacity-60"><MatriqLoader size="small" v-if="saving" /><Save v-else class="h-4 w-4" />{{ tutor && !initial ? 'Kirim untuk Review' : 'Simpan Soal' }}</button></div>
  </form>
</template>
