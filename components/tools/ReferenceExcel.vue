<script setup>
import { Download, FileCheck2, Upload } from 'lucide-vue-next'
import {subjectNames,subjectCodes} from '~/utils/curriculum'
import ImportQuestionsModal from '~/components/question-bank/ImportQuestionsModal.vue'
import {usePlanning} from '~/composables/usePlanning'
import Entry from './Entry.vue'

const props=defineProps({mode:String,kind:String,subject:String,topics:Array,states:Object})
const emit=defineEmits(['close','imported','downloaded'])
const exporting=props.mode==='export'
const label=props.kind==='formula'?'Rumus':'Kamus'
const slug=props.kind==='formula'?'bank-rumus':'kamus-utbk'
const {call,busy,error}=usePlanning('reference')
const query=reactive({subject:props.subject,category:'',status:'',kind:props.kind})
const categories=computed(()=>props.topics.filter(t=>(t.kind==='formula')===(props.kind==='formula')&&(!query.subject||t.subject===query.subject)))
const total=ref(null),part=ref(0),report=ref(null),saved=ref(0)
const published=ref(0)
const activeCount=computed(()=>props.kind==='formula'?report.value?.rows.filter(row=>row.status==='live').length||0:0)
const size=computed(()=>Math.min(200,Math.max(0,total.value-200*part.value)))
const blocked=computed(()=>busy.value||report.value&&(!report.value.valid||report.value.errors.length>0))
async function count(){
 if(!exporting)return
 total.value=null
 part.value=0
 const result=await call('count',{...query})
 if(result)total.value=result.total
}
watch(query,count,{immediate:true})
async function download(examples=false){
 if(exporting){
   if(!size.value)return
   const name=slug+'-'+(query.subject||'semua')+'-'+(part.value+1)+'.xlsx'
   if(await call('export',{...query,batch:part.value,expected:total.value},null,name))emit('downloaded',size.value)
 }else{
   await call('template',{kind:props.kind,examples},null,'template-'+slug+(examples?'-contoh':'-kosong')+'.xlsx')
 }
}
function clear(){report.value=null;error.value=''}
async function process(file){
 if(!file||blocked.value)return
 if(!report.value){
   report.value=await call('preview',{kind:props.kind},file)
   return
 }
 const n=await call('import',{kind:props.kind},file)
 if(n){
   saved.value=n
   published.value=activeCount.value
   emit('imported',report.value.rows[0].subject,published.value===n?'live':published.value?'':'draft')
   report.value=null
 }
}
</script>
<template>
<Teleport to="body">
  <ImportQuestionsModal
    :heading="(exporting?'Ekspor ':'Impor ')+label"
    :hint="exporting?'Excel (.xlsx) · Maksimal 200 materi per file':'Excel (.xlsx) · Maksimal 1,4 MB dan 200 materi'"
    :limit-bytes="1400000" :locked="busy" :reviewing="exporting||!!report" :finished="!!saved"
    @close="emit('close')" @clear="clear">
    <template #downloads>
      <div v-if="exporting" class="export-options grid min-w-0 gap-4">
        <label>Subtes
          <select v-app-select aria-label="Subtes ekspor" :disabled="busy" v-model="query.subject" @change="query.category=''">
            <option v-for="code in subjectCodes" :key="code" :value="code">{{code}} · {{subjectNames[code]}}</option>
            <option value="">Seluruh subtes</option>
          </select>
        </label>
        <label>Kategori
          <select v-app-select aria-label="Kategori ekspor" :disabled="busy" v-model="query.category">
            <option value="">Semua kategori</option>
            <option v-for="t in categories" :key="t.id" :value="t.name">{{t.subject}} · {{t.name}}</option>
          </select>
        </label>
        <label>Status publikasi
          <select v-app-select aria-label="Status publikasi" :disabled="busy" v-model="query.status">
            <option value="">Semua status</option>
            <option v-for="(title,k) in states" :key="k" :value="k">{{title}}</option>
          </select>
        </label>
        <label v-if="total>200">Bagian file
          <select v-app-select v-model.number="part" :disabled="busy">
            <option v-for="n in Math.ceil(total/200)" :key="n" :value="n-1">{{(n-1)*200+1}}–{{Math.min(total,n*200)}} dari {{total}}</option>
          </select>
        </label>
        <div class="rounded-xl bg-pale-blue p-4 text-sm text-on-surface" role="status">
          <strong v-if="total!==null">{{size}} materi akan diekspor</strong>
          <p v-if="total===0">Ubah subtes, kategori, atau status untuk mencari materi.</p>
          <p v-if="total>200">Ada {{total}} materi. Unduh tiap bagian agar file bisa diimpor kembali.</p>
        </div>
      </div>
      <div v-else-if="!report&&!saved" class="space-y-3">
        <h3 class="font-bold">Unduh template Excel</h3>
        <div class="flex flex-wrap gap-2">
          <BankAction :disabled="busy" @click="download(false)"><Download class="size-4"/>Template kosong</BankAction>
          <BankAction :disabled="busy" @click="download(true)"><Download class="size-4"/>Template dengan contoh</BankAction>
        </div>
        <p class="text-sm">Pilih <b>IMPORT</b> pada kolom aksi. Baris <b>CONTOH</b> dilewati.</p>
      </div>
    </template>
    <template #review>
      <div v-if="busy" class="grid min-h-16 place-items-center"><MatriqLoader/></div>
      <p v-if="error" role="alert" class="break-words rounded-xl bg-danger-soft p-3 text-sm text-danger-rose">{{error}}</p>
      <p v-if="saved" role="status" class="rounded-xl bg-success-soft p-4 font-bold">
        {{saved}} materi berhasil diimpor. {{published}} terbit dan {{saved-published}} tersimpan sebagai draf.
      </p>
      <p v-else-if="kind==='formula'&&!report" class="text-sm">Admin dapat mengisi kolom status dengan active untuk langsung menerbitkan materi. Gunakan draft atau kosongkan untuk menyimpan draf. Tutor perlu mengajukan draf untuk ditinjau.</p>
      <div v-if="report" class="space-y-3 text-sm [overflow-wrap:anywhere]">
        <p role="status" class="rounded-xl bg-pale-blue p-3 font-bold">{{report.valid}} valid · {{report.total-report.valid}} bermasalah · {{report.skipped}} contoh dilewati</p>
        <p v-if="!report.total">Belum ada materi untuk diimpor. Isi baris baru dengan aksi IMPORT.</p>
        <div v-if="report.errors.length" role="alert" class="space-y-2 rounded-xl bg-danger-soft p-3 text-danger-rose">
          <strong>Perbaiki file, lalu unggah kembali.</strong>
          <p v-for="(e,i) in report.errors" :key="i">Baris {{e.row}}, kolom {{e.column}} · {{e.message}}</p>
        </div>
        <p v-else-if="activeCount" class="font-bold">{{activeCount}} materi akan langsung terbit dan {{report.valid-activeCount}} akan disimpan sebagai draf.</p>
        <p v-else-if="report.valid">Semua materi masuk sebagai draf baru. Materi lama tetap tersimpan.</p>
        <details v-for="x in report.rows" :key="x._row" class="border-b border-soft-blue pb-2">
          <summary class="cursor-pointer font-bold">{{x._row}} · {{x.subject}} · {{x.title}}<span v-if="kind==='formula'"> · {{x.status==='live'?'Terbit':'Draf'}}</span></summary>
          <Entry :row="x"/>
        </details>
      </div>
    </template>
    <template #actions="{file,reset}">
      <BankAction v-if="!saved" :disabled="busy" @click="emit('close')">Batal</BankAction>
      <BankAction v-if="saved" primary @click="emit('close')">Selesai</BankAction>
      <BankAction v-else-if="exporting" primary :disabled="busy||!size" @click="download()"><Download class="size-4"/>Ekspor</BankAction>
      <BankAction v-else-if="report&&blocked&&!busy" primary @click="reset">Ganti file</BankAction>
      <BankAction v-else primary :disabled="!file||blocked" @click="process(file)">
        <Upload v-if="report" class="size-4"/><FileCheck2 v-else class="size-4"/>{{report?(activeCount?'Impor dan terbitkan '+activeCount+' materi':'Impor '+report.valid+' draf'):'Validasi file'}}
      </BankAction>
    </template>
  </ImportQuestionsModal>
</Teleport>
</template>
<style scoped>
.export-options label{display:grid;gap:.4rem;min-width:0;font-size:.9rem;font-weight:700}
.export-options select{width:100%;min-width:0;border:1px solid #64748b;border-radius:.75rem;padding:.6rem;min-height:44px;background:white}
.bank-action:disabled{opacity:.55;cursor:not-allowed}
</style>
