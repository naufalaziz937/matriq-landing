<script setup>
import { Building2, ChevronDown, Search, SlidersHorizontal } from 'lucide-vue-next'
import { campusResults } from '~/utils/campusCatalog'
const props=defineProps({modelValue:[Number,String],items:{type:Array,default:()=>[]},busy:Boolean})
const emit=defineEmits(['update:modelValue','change'])
const open=ref(false),filters=ref(false),text=ref(''),query=ref(''),kind=ref(''),province=ref(''),route=ref('')
const field=ref(),trigger=ref(),limit=ref(12),failed=reactive(new Set())
const current=computed(()=>props.items.find(x=>String(x.id)===String(props.modelValue)))
const provinces=computed(()=>[...new Map(props.items.map(x=>[x.provinsi_kode,x.provinsi])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]))))
const routes=computed(()=>[...new Set(props.items.flatMap(x=>x.direktori?.jalur||[]))].sort())
const found=computed(()=>campusResults(props.items,query.value,kind.value,province.value,route.value))
let timer
watch(text,s=>{clearTimeout(timer);timer=setTimeout(()=>query.value=s,170)})
watch([query,kind,province,route],()=>{limit.value=12})
onBeforeUnmount(()=>clearTimeout(timer))
function toggle(){open.value=!open.value;nextTick(()=>open.value?field.value?.focus():trigger.value?.focus())}
function choose(item){
 if(String(props.modelValue)!==String(item.id)){
 emit('update:modelValue',String(item.id))
 emit('change',item)
 }
 toggle()
}
function reset(){text.value=query.value=kind.value=province.value=route.value=''}
</script>
<template>
<div class="campus-picker" @keydown.esc.stop="open && toggle()">
<button ref="trigger" type="button" class="pick" aria-label="Pilih kampus" :aria-expanded="open" @click="toggle">
<Building2 :size="19"/><span>{{current?.nama || (modelValue?'Kampus tersimpan · '+modelValue:'Pilih kampus')}}</span><ChevronDown :size="16"/>
</button>
<section v-if="open" class="pane" aria-label="Pencarian PTN">
<div class="bar"><Search :size="16"/><input ref="field" v-model="text" type="search" placeholder="Nama, singkatan, kota…" aria-label="Cari kampus" maxlength="100" @keydown.enter.prevent="found.length===1 && choose(found[0])">
<button type="button" aria-label="Filter kampus" :aria-expanded="filters" @click="filters=!filters"><SlidersHorizontal :size="18"/></button></div>
<div v-if="filters" class="filter">
<select v-model="kind" v-app-select aria-label="Jenis kampus"><option value="">Semua kampus</option><option v-for="i in ['Universitas','Institut','Politeknik','Sekolah Tinggi','PTKN']" :key="i" :value="i">{{i==='PTKN'?'Keagamaan negeri':i}}</option></select>
<select v-model="province" v-app-select aria-label="Provinsi kampus"><option value="">Semua provinsi</option><option v-for="[code,name] in provinces" :key="code" :value="code">{{name}}</option></select>
<select v-model="route" v-app-select aria-label="Jalur penerimaan"><option value="">Semua jalur</option><option v-for="i in routes" :key="i">{{i}}</option></select>
</div>
<div class="count"><span role="status">{{found.length}} kampus</span><button type="button" @click="reset">Atur ulang</button></div>
<MatriqSkeleton v-if="busy" :rows="2"/>
<p v-else-if="!found.length">{{items.length?'Coba nama lain atau hapus filter.':'Daftar kampus belum tersedia.'}}</p>
<div v-else class="results">
<button v-for="c in found.slice(0,limit)" :key="c.id" type="button" class="pick option" :aria-pressed="current?.id===c.id" @click="choose(c)">
<img v-if="c.direktori?.logo && !failed.has(c.id)" loading="lazy" width="34" height="34" :src="c.direktori.logo" alt="" referrerpolicy="no-referrer" @error="failed.add(c.id)">
<Building2 v-else :size="34" aria-hidden="true"/>
<span><strong>{{c.singkatan}}</strong> {{c.nama}}<small>{{c.kota}} · {{c.provinsi}} · {{c.jenis}}{{c.direktori?.ptkn?' · PTKN':''}}</small></span>
</button>
<button v-if="found.length>limit" type="button" class="more" @click="limit+=12">Tampilkan lagi</button>
</div></section>
</div>
</template>
<style scoped>
.campus-picker{min-width:0;color:var(--learn-ink);font-size:13px;line-height:1.4}
.pick,.pane{width:100%;min-width:0;border:2px solid var(--learn-border);border-radius:14px;background:var(--learn-surface);padding:10px;box-shadow:2px 3px var(--learn-border)}
.pick,.bar,.count{display:flex;align-items:center;gap:9px;text-align:left}
.pick span,.bar input{flex:1;min-width:0;overflow-wrap:anywhere}
.pick img,.pick svg{flex:none;object-fit:contain}
.pick img{background:white;border-radius:9px;padding:2px;height:34px;width:34px}
.pick{min-height:44px;font-weight:700}
.pane{margin-top:9px}
.bar{border-bottom:2px solid var(--learn-border)}
.bar input{background:transparent;padding:10px 0;color:inherit}
.bar button,.more{background:#ffc443;color:#151b45;padding:10px;border-radius:11px;border:2px solid #151b45}
.count{justify-content:space-between;font-weight:700;padding:9px 2px}
.filter{display:grid;gap:6px;padding-top:10px;grid-template-columns:minmax(0,1fr)}
.results{max-height:min(38dvh,330px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--learn-primary) var(--learn-bg)}
.option{box-shadow:none;border-color:transparent;border-radius:10px}
.option:hover,.option[aria-pressed=true]{background:var(--learn-blue);border-color:var(--learn-border)}
.option strong{display:block;color:var(--learn-primary)}
.option small{display:block;font-size:12px;font-weight:500;color:var(--learn-muted)}
.more{width:100%;font-weight:800}
</style>
