<script setup>
import {X} from 'lucide-vue-next'
import {subjectCodes,subjectNames} from '~/utils/curriculum'
import {lipGroup,lipGroups} from '~/utils/lip'
import Entry from './Entry.vue'
import MediaInput from './MediaInput.vue'
const props=defineProps({draft:Object,topics:Array,busy:Boolean,error:String,admin:Boolean})
const emit=defineEmits(['save','cancel'])
const x=reactive({level:'1',category:'',...props.draft}),uploading=ref(0),problem=ref('')
const link=ref('')
const gallery=ref(JSON.parse(x.gallery||'[]'))
watch(gallery,v=>x.gallery=JSON.stringify(v),{deep:true})
function append(kind,url){
 if(gallery.value.length>=8){problem.value='Maksimal delapan media.';return}
 gallery.value.push({kind,url})
}
function embed(){
 try{
 const u=new URL(link.value)
 const code=u.hostname==='youtu.be'?u.pathname.slice(1):['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)?u.searchParams.get('v'):null
 if(!/^[\w-]{11}$/.test(code||''))throw Error()
 append('youtube',code);link.value='';problem.value=''
 }catch{problem.value='Gunakan tautan video YouTube atau youtu.be.'}
}
function shift(i,to){gallery.value.splice(to,0,...gallery.value.splice(i,1))}
const formula=x.kind==='formula'
const group=ref(x.lip_group || (lipGroup(x.category)==='UNCLASSIFIED'?'':lipGroup(x.category)))
const publication=ref('draft'),body=ref(),preview=ref(),showing=ref(false)
const available=computed(()=>props.topics.filter(t=>t.kind===x.kind&&t.subject===x.subject&&(!group.value||lipGroup(t.name)===group.value)))
const fields=formula?{
 title:'Judul rumus',topic:'Topik',notation:'Rumus / LaTeX',meaning:'Penjelasan konsep',variables:'Keterangan variabel',conditions:'Syarat penggunaan',
 example:'Contoh penggunaan',usage:'Penyelesaian',problem:'Contoh soal',solution:'Pembahasan',tip:'Tips',mistake:'Kesalahan umum',practice:'Kategori latihan terkait',related:'Materi terkait',source:'Sumber HTTPS'
}:{
 title:'Istilah',class:'Jenis kata',meaning:'Arti',example:'Contoh kalimat',usage:'Penggunaan',translation:'Terjemahan',standard:'Baku',nonstandard:'Tidak baku',synonym:'Sinonim',antonym:'Antonim',related:'Istilah terkait',source:'Sumber HTTPS'
}
const long=new Set(['meaning','usage','example','problem','solution','notation'])
const required=new Set(['title','meaning','example','usage','category',...(formula?['notation','variables','conditions','mistake']:['class','source'])])
const touched=reactive(new Set())
function touch(e){if(e.target.name)touched.add(e.target.name)}
function issue(k){
 const v=String(x[k]||'').trim()
 if(!v && touched.has(k)&&required.has(k))return k==='category'?'Pilih kategori.':'Bagian ini wajib diisi.'
 if(new TextEncoder().encode(v).length>3200)return 'Persingkat isian hingga maksimal 3.200 byte.'
 if(k==='source'&&v){
   try{const u=new URL(v);if(u.protocol==='https:'&&u.host&&!u.username&&!u.password)return ''}catch{}
   return 'Gunakan URL HTTPS tanpa kredensial.'
 }
 return ''
}
function changeSubject(){
 group.value='';x.category=''
 if(!formula)x.kind=x.subject==='LBE'?'en':'id'
}
function track(started){uploading.value+=started?1:-1}
function close(){if(!props.busy&&!uploading.value)emit('cancel')}
function jump(){
 if(showing.value)body.value.scrollTo({top:0,behavior:motionScroll()})
 else scrollToContent(preview.value)
 showing.value=!showing.value
}
async function submit(){
 if(props.busy||uploading.value)return
 required.forEach(k=>touched.add(k))
 if(['category',...Object.keys(fields)].some(issue)){
   await nextTick()
   scrollToContent(body.value.querySelector('[role=alert]'),'center')
   return
 }
 emit('save',{...x},publication.value)
}
</script>
<template>
<Teleport to="body">
  <div class="reference-overlay" @click.self="close">
    <section v-app-modal="close" role="dialog" aria-modal="true" aria-labelledby="editor-heading"
      :aria-busy="busy||!!uploading" class="study-tools reference-editor">
      <header>
        <h2 id="editor-heading">{{x.id?'Edit':'Tambah'}} {{formula?'Rumus':'Istilah'}}</h2>
        <button type="button" aria-label="Tutup editor" :disabled="busy||!!uploading" @click="close"><X :size="20"/></button>
      </header>
      <div class="editor-body" ref="body">
        <form id="reference-form" novalidate @submit.prevent="submit" class="grid min-w-0 content-start gap-4 sm:grid-cols-2" @focusout="touch">
          <label>Subtes
            <select v-app-select v-model="x.subject" @change="changeSubject">
              <option v-for="code in subjectCodes" :key="code" :value="code">{{code}} · {{subjectNames[code]}}</option>
            </select>
          </label>
          <label v-if="x.subject==='LIP'">Kelompok LIP
            <select v-app-select v-model="group" @change="x.category=''">
              <option value="">Semua materi</option>
              <option v-for="g in lipGroups" :key="g.code" :value="g.code">{{g.name}}</option>
            </select>
          </label>
          <label>Kategori
            <select v-app-select v-model="x.category" name="category" required aria-label="Kategori" :disabled="!available.length">
              <option value="" disabled>Pilih kategori</option>
              <option v-for="t in available" :key="t.id" :value="t.name">{{t.name}}</option>
            </select>
            <small v-if="!available.length">{{admin?'Tambahkan kategori lewat Kelola kategori di daftar materi.':'Belum ada kategori. Hubungi Admin atau pilih subtes lain.'}}</small>
            <small v-else-if="issue('category')" role="alert">{{issue('category')}}</small>
          </label>
          <label v-if="formula" class="sm:col-span-2">Level
            <select v-app-select v-model="x.level"><option v-for="n in 4" :key="n" :value="String(n)">{{n}}</option></select>
          </label>
          <label v-for="(label,k) in fields" :key="k" :class="{'sm:col-span-2':long.has(k)}">
            {{label}}
            <textarea v-if="long.has(k)" v-model="x[k]" rows="3" :name="k" :aria-label="label" :required="required.has(k)" :aria-invalid="!!issue(k)"/>
            <input v-else v-model="x[k]" :name="k" :aria-label="label" :type="k==='source'?'url':'text'" :maxlength="k==='title'?140:3200" :required="required.has(k)" :aria-invalid="!!issue(k)">
            <small v-if="issue(k)" role="alert">{{issue(k)}}</small>
            <small v-if="k==='notation'">Untuk LaTeX, apit rumus dengan tanda dolar. Contoh $x^2$.</small>
            <span v-if="k==='notation'" class="actions">
              <button v-for="s in '²³√×÷πΣ≤≥≠ₙ'" :key="s" type="button" @click="x.notation=(x.notation||'')+s">{{s}}</button>
            </span>
          </label>
          <template v-if="formula">
            <h3 class="sm:col-span-2 font-extrabold">Gambar dan video</h3>
            <MediaInput label="Ilustrasi" multiple @busy="track" @uploaded="append('image',$event)"/>
            <MediaInput label="Video MP4" video @busy="track" @uploaded="append('video',$event)"/>
            <MediaInput label="Thumbnail video" @busy="track" @uploaded="x.poster=$event"/>
            <button v-if="x.poster" type="button" @click="x.poster=''">Lepas thumbnail</button>
            <label>YouTube<input v-model="link" placeholder="https://youtu.be/…"></label>
            <button type="button" class="self-end" :disabled="!link" @click="embed">Sematkan video</button>
            <p v-if="problem" role="alert">{{problem}}</p>
            <div v-for="(m,i) in gallery" :key="i" class="actions sm:col-span-2">
              {{i+1}} · {{m.kind}} <button type="button" :disabled="!i" @click="shift(i,i-1)">Naik</button><button type="button" :disabled="i===gallery.length-1" @click="shift(i,i+1)">Turun</button><button type="button" @click="gallery.splice(i,1)">Lepas</button>
            </div>
          </template>
          <button v-if="x.diagram" type="button" @click="x.diagram=''">Hapus diagram</button>
          <label class="sm:col-span-2">Status publikasi
            <select v-app-select v-model="publication">
              <option value="draft">Simpan sebagai draf</option>
              <option value="pending">Ajukan untuk ditinjau</option>
            </select>
            <small v-if="draft.status==='live'">Setelah disimpan, materi ini tidak tampil untuk siswa sampai diterbitkan kembali.</small>
          </label>
        </form>
        <aside ref="preview" class="min-w-0">
          <h3 class="mb-3 font-extrabold">Pratinjau</h3>
          <Entry :row="x"/>
        </aside>
      </div>
      <footer>
        <p v-if="error" role="alert">{{error}}</p>
        <div class="actions">
          <button class="preview-toggle mr-auto" type="button" @click="jump">{{showing?'Form':'Pratinjau'}}</button>
          <button type="button" :disabled="busy||!!uploading" @click="close">Batal</button>
          <button class="primary" form="reference-form" :disabled="busy||!!uploading||!available.length">{{busy?'Menyimpan…':'Simpan'}}</button>
        </div>
      </footer>
    </section>
  </div>
</Teleport>
</template>
<style scoped>
.reference-overlay{position:fixed;inset:0;z-index:1100;display:grid;place-items:center;background:rgb(14 35 73 / .56);padding:clamp(.4rem,2vw,1.25rem)}
.reference-editor.study-tools{background:white;color:#142c51;grid-template-rows:auto minmax(0,1fr) auto;gap:0;padding:0;width:min(100%,1080px);height:min(92dvh,900px);border:2px solid #18305a;border-radius:1.25rem;box-shadow:4px 5px #18305a;overflow:hidden}
header,footer{padding:.85rem clamp(.75rem,2vw,1.5rem)}
header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #18305a;background:#ffdf71}
footer{border-top:1px solid #b4c7df}
.editor-body{overflow:auto;overscroll-behavior:contain;display:grid;align-items:start;gap:1.5rem;padding:clamp(.8rem,2vw,1.5rem);scroll-padding:1rem}
[role=alert]{color:#a21b32;font-size:.875rem;font-weight:700}
.reference-editor [aria-invalid=true]{border-color:#a21b32}
.reference-editor :deep(.app-select){min-width:0}
.reference-editor small{font-weight:500}
.reference-editor label:has(> :required) :is(input,textarea){border-left:3px solid #2857ae}
@media(min-width:920px){footer .actions{justify-content:flex-end}footer .preview-toggle{display:none}.editor-body{grid-template-columns:minmax(0,3fr) minmax(0,2fr)}aside{position:sticky;top:0;max-height:calc(min(92dvh,900px) - 12rem);overflow:auto}}
@media(max-width:540px){footer .actions{gap:.35rem}footer .actions button{padding:.35rem .55rem;font-size:.83rem}.reference-editor.study-tools{height:96dvh}}
</style>
