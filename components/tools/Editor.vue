<script setup>
import Entry from './Entry.vue'
import MediaInput from './MediaInput.vue'
const props=defineProps({draft:Object,topics:Array,busy:Boolean})
const emit=defineEmits(['save','cancel'])
const x=reactive({...props.draft}),uploading=ref(0),problem=ref('')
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
const fields=computed(()=>x.kind==='formula'?{notation:'Notasi',variables:'Variabel',conditions:'Syarat',mistake:'Kesalahan umum',tip:'Tips',topic:'Topik',practice:'Nama kategori latihan terkait',problem:'Contoh soal',solution:'Pembahasan'}:{class:'Jenis kata',translation:'Terjemahan',standard:'Baku',nonstandard:'Tidak baku',synonym:'Sinonim',antonym:'Antonim'})
</script>
<template>
<section class="learning-card grid gap-6 lg:grid-cols-2">
<form class="grid gap-3 sm:grid-cols-2" @submit.prevent="emit('save',{...x})">
<label v-if="x.kind!=='formula'">Bahasa<select v-app-select v-model="x.kind" @change="x.category=''"><option value="id">Indonesia</option><option value="en">Inggris</option></select></label>
<label>Kategori<select v-app-select v-model="x.category" required><option v-for="t in topics.filter(t=>t.kind===x.kind)" :key="t.id" :value="t.name">{{t.name}}</option></select></label>
<label>Judul<input v-model.trim="x.title" required maxlength="140"></label>
<label class="sm:col-span-2">Penjelasan<textarea v-model="x.meaning" required /></label>
<div v-if="x.kind==='formula'" class="actions sm:col-span-2"><button v-for="s in '²³√×÷πΣ≤≥≠ₙ'" :key="s" type="button" @click="x.notation=(x.notation||'')+s">{{s}}</button></div>
<label v-for="(name,k) in fields" :key="k">{{name}}<input v-model="x[k]" :required="['notation','variables','conditions','mistake','class'].includes(k)"></label>
<label>Contoh<textarea v-model="x.example" required /></label>
<label>{{x.kind==='formula'?'Penyelesaian':'Penggunaan'}}<textarea v-model="x.usage" required /></label>
<label>Materi terkait<input v-model="x.related"></label>
<label>Sumber HTTPS<input v-model="x.source" type="url" :required="x.kind!=='formula'"></label>
<template v-if="x.kind==='formula'">
<label>Level<select v-app-select v-model="x.level"><option v-for="n in 4" :key="n" :value="String(n)">{{n}}</option></select></label>
<small>Subtes mengikuti kategori. Notasi mendukung LaTeX.</small>
<MediaInput label="Ilustrasi" multiple @busy="uploading += $event ? 1 : -1" @uploaded="append('image',$event)"/>
<MediaInput label="Video MP4" video @busy="uploading += $event ? 1 : -1" @uploaded="append('video',$event)"/>
<MediaInput label="Thumbnail video" @busy="uploading += $event ? 1 : -1" @uploaded="x.poster=$event"/>
<button v-if="x.poster" type="button" @click="x.poster=''">Lepas thumbnail</button>
<label>YouTube<input v-model="link" placeholder="https://youtu.be/…"></label><button type="button" @click="embed">Sematkan video</button>
<div v-for="(m,i) in gallery" :key="i" class="actions sm:col-span-2">
{{i+1}} · {{m.kind}} <button type="button" :disabled="!i" @click="shift(i,i-1)">Naik</button><button type="button" :disabled="i===gallery.length-1" @click="shift(i,i+1)">Turun</button><button type="button" @click="gallery.splice(i,1)">Lepas</button>
</div></template>
<button v-if="x.diagram" type="button" @click="x.diagram=''">Hapus diagram</button>
<p v-if="problem" role="alert">{{problem}}</p>
<div class="actions sm:col-span-2"><button class="primary" :disabled="busy||!!uploading">Simpan draf</button><button type="button" :disabled="!!uploading" @click="emit('cancel')">Batal</button></div>
</form>
<aside><h2 class="mb-3">Pratinjau</h2><Entry :row="x"/></aside>
</section>
</template>
