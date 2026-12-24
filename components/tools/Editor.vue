<script setup>
import Entry from './Entry.vue'
import {useQuestionBankStore} from '~/stores/api/questionBank'
const props=defineProps({draft:Object,topics:Array,busy:Boolean})
const emit=defineEmits(['save','cancel'])
const x=reactive({...props.draft}),uploading=ref(false),problem=ref('')
const bank=useQuestionBankStore()
const fields=computed(()=>x.kind==='formula'?{notation:'Notasi',variables:'Variabel',conditions:'Syarat',mistake:'Kesalahan umum',tip:'Tips'}:{class:'Jenis kata',translation:'Terjemahan',standard:'Baku',nonstandard:'Tidak baku',synonym:'Sinonim',antonym:'Antonim'})
async function upload(e){
 const f=e.target.files[0]
 if(!f)return
 uploading.value=true
 problem.value=''
 try{x.diagram=(await bank.uploadQuestionImage(f)).data.url}
 catch{problem.value='Diagram gagal diunggah. Periksa ukuran dan format gambar.'}
 finally{uploading.value=false}
}
</script>
<template>
<section class="learning-card grid gap-6 lg:grid-cols-2">
<form class="grid gap-3 sm:grid-cols-2" @submit.prevent="emit('save',{...x})">
<label v-if="x.kind!=='formula'">Bahasa<select v-model="x.kind" @change="x.category=''"><option value="id">Indonesia</option><option value="en">Inggris</option></select></label>
<label>Kategori<select v-model="x.category" required><option v-for="t in topics.filter(t=>t.kind===x.kind)" :key="t.id">{{t.name}}</option></select></label>
<label>Judul<input v-model.trim="x.title" required maxlength="140"></label>
<label class="sm:col-span-2">Penjelasan<textarea v-model="x.meaning" required /></label>
<div v-if="x.kind==='formula'" class="actions sm:col-span-2"><button v-for="s in '²³√×÷πΣ≤≥≠ₙ'" :key="s" type="button" @click="x.notation=(x.notation||'')+s">{{s}}</button></div>
<label v-for="(name,k) in fields" :key="k">{{name}}<input v-model="x[k]" :required="['notation','variables','conditions','mistake','class'].includes(k)"></label>
<label>Contoh<textarea v-model="x.example" required /></label>
<label>{{x.kind==='formula'?'Penyelesaian':'Penggunaan'}}<textarea v-model="x.usage" required /></label>
<label>Materi terkait<input v-model="x.related"></label>
<label>Sumber HTTPS<input v-model="x.source" type="url" :required="x.kind!=='formula'"></label>
<label v-if="x.kind==='formula'">Diagram<input type="file" accept="image/png,image/jpeg,image/webp" @change="upload"></label>
<button v-if="x.diagram" type="button" @click="x.diagram=''">Hapus diagram</button>
<p v-if="problem" role="alert">{{problem}}</p>
<div class="actions sm:col-span-2"><button class="primary" :disabled="busy||uploading">Simpan draf</button><button type="button" @click="emit('cancel')">Batal</button></div>
</form>
<aside><h2 class="mb-3">Pratinjau</h2><Entry :row="x"/></aside>
</section>
</template>
