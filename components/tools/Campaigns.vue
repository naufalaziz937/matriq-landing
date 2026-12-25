<script setup>
import {usePlanning} from '~/composables/usePlanning'
import {useElementSize} from '@vueuse/core'
import {settings,destinations} from './event'
import EventBannerEditor from './EventBannerEditor.vue'
import CampaignBanner from './CampaignBanner.vue'
import MediaInput from './MediaInput.vue'
const {call,error,busy}=usePlanning('campaign')
const preview=ref()
const {width}=useElementSize(preview)
const statuses={Draft:'Draf',Scheduled:'Terjadwal',Active:'Aktif',Inactive:'Nonaktif',Ended:'Berakhir'}
function toggle(r){
 save({...r,enabled:!r.enabled,banner:{...settings(r),inactive:r.enabled}})
}
const rows=ref([]),x=ref(null),page=ref(0),more=ref(false),uploading=ref(0)
const labels={rhythm:'Waktu favorit',growth:'Kenaikan terbesar',tough:'Topik menantang',personality:'Gaya belajar',days:'Hari belajar',answered:'Soal',hits:'Jawaban benar',accuracy:'Akurasi',top:'Paling sering',strong:'Subtes terkuat',trend:'Tren akurasi',streak:'Streak',repaired:'Perbaikan',minutes:'Menit fokus',sessions:'Sesi fokus',quiz:'Quiz Kilat',games:'Pertandingan',badges:'Lencana',xp:'XP',challenge:'Tantangan',score:'Skor tryout',delta:'Perubahan skor',campus:'Target kampus'}
const dates={from:'Awal statistik',until:'Akhir statistik',starts:'Mulai tayang',ends:'Akhir tayang'}
const local=n=>new Date(n+25200000).toISOString().slice(0,16)
function edit(row){
 const now=Date.now()
 x.value=row?{...row,scenes:[...row.scenes]}:{title:'',description:'',cta:'Buka ceritaku',from:now-30*86400000,until:now,starts:now,ends:now+7*86400000,enabled:false,color:'#123aa8',celebrate:true,scenes:['days','answered','minutes','rhythm','streak','top','strong','growth','tough','quiz','games','accuracy','personality']}
 x.value.banner=settings(x.value)
}
async function load(n=0){
 const d=await call('list',{page:n})
 if(d){rows.value=d.rows;more.value=d.more;page.value=n}
}
async function save(item){
 if(await call('save',{campaign:item.banner.destination!=='wrapped'&&!item.scenes.length?{...item,scenes:['days']}:item})){x.value=null;await load()}
}
function move(i,d){const a=x.value.scenes;a.splice(i+d,0,...a.splice(i,1))}
onMounted(()=>load())
</script>
<template>
<MatriqLoader v-if="busy"/>
<p v-if="error" role="alert">{{error}}</p>
<section v-if="!x" class="learning-card space-y-4">
<button class="sun" @click="edit()">Buat kampanye</button>
<p v-if="!busy&&!rows.length">Belum ada kampanye.</p>
<article v-for="r in rows" :key="r.id" class="border-t pt-4"><h2>{{r.title}}</h2><p>{{r.banner?.internal||destinations[r.banner?.destination||'wrapped']}} · {{statuses[r.status]}} · {{local(r.starts).replace('T',' ')}} WIB</p>
<div class="actions mt-2"><button @click="edit(r)">Edit</button><button @click="toggle(r)">{{r.enabled?'Nonaktifkan':'Aktifkan'}}</button></div></article>
<MatriqPagination v-if="page||more" :page="page+1" :size="20" :count="rows.length" :more="more" @change="load($event-1)"/>
</section>
<div v-else class="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
<form class="learning-card grid min-w-0 gap-3" @submit.prevent="save(x)">
<label>Nama internal<input v-model.trim="x.banner.internal" maxlength="100"></label>
<label>Judul kampanye<input required v-model.trim="x.title"></label>
<label>Deskripsi<textarea required v-model.trim="x.description"/></label>
<label>Teks pendamping<input required v-model.trim="x.cta"></label>
<label>Tujuan klik<select v-app-select v-model="x.banner.destination"><option v-for="(label,key) in destinations" :key="key" :value="key">{{label}}</option></select></label>
<label>Prioritas<input required type="number" min="0" max="999" v-model.number="x.banner.priority"></label>
<p class="text-sm">Angka yang lebih tinggi tampil lebih dulu.</p>
<label>Target siswa<select v-app-select :value="x.banner.year?'year':'all'" @change="x.banner.year=$event.target.value==='all'?0:new Date().getFullYear()"><option value="all">Semua siswa</option><option value="year">Menurut tahun lulus</option></select></label>
<label v-if="x.banner.year!==0">Tahun lulus<input type="number" required min="1900" max="2100" v-model.number="x.banner.year"></label>
<EventBannerEditor :item="x"/>
<label v-for="(label,k) in dates" v-show="x.banner.destination==='wrapped'||['starts','ends'].includes(k)" :key="k">{{label}} (WIB)<AppDateField timed required :model-value="local(x[k])" @update:model-value="v=>x[k]=Date.parse(v+'+07:00')"/></label>
<template v-for="(label,k) in {desktop:'Ikon desktop',mobile:'Ikon ponsel',clip:'Video MP4'}" :key="k">
<MediaInput :label="label" :video="k==='clip'" @busy="uploading += $event ? 1 : -1" @uploaded="x[k]=$event"/>
<button v-if="x[k]" type="button" @click="x[k]=''">Lepas {{label}}</button></template>
<template v-if="x.banner.destination==='wrapped'">
<fieldset class="grid grid-cols-2 gap-2"><legend class="font-bold">Statistik</legend>
<label class="!flex items-center" v-for="(label,k) in labels" :key="k"><input v-model="x.scenes" :value="k" type="checkbox">{{label}}</label></fieldset>
<label class="!flex"><input type="checkbox" v-model="x.celebrate">Konfeti pada penutup</label>
</template>
<label v-if="!x.enabled">Status<select v-app-select v-model="x.banner.inactive"><option :value="false">Draf</option><option :value="true">Nonaktif</option></select></label>
<label class="!flex"><input type="checkbox" v-model="x.enabled" @change="x.banner.inactive=false">Tayangkan sesuai jadwal</label>
<div class="actions"><button class="primary" :disabled="busy||!!uploading||(x.banner.destination==='wrapped'&&!x.scenes.length)">Simpan kampanye</button><button type="button" :disabled="!!uploading" @click="x=null">Batal</button></div>
</form>
<aside class="min-w-0 space-y-3 lg:sticky lg:top-24">
<div ref="preview" class="overflow-hidden">
<h2>Pratinjau banner</h2>
<p class="my-2 text-sm font-bold">Desktop</p>
<div style="width:720px;transform-origin:top left" :style="{transform:'scale('+Math.min(1,width/720)+')'}"><CampaignBanner :item="x" preview/></div>
<p class="mb-2 text-sm font-bold">Ponsel</p>
<div class="max-w-[360px] pb-2"><CampaignBanner :item="x" preview mobile/></div>
</div>
<img v-if="x.mobile" alt="Banner mobile" class="max-h-36" :src="x.mobile"/>
<video v-if="x.clip" controls playsinline preload="none" :src="x.clip"/>
<template v-if="x.banner.destination==='wrapped'"><h2>Urutan cerita</h2>
<div v-for="(k,i) in x.scenes" :key="k" class="actions"><b class="mr-auto">{{i+1}}. {{labels[k]}}</b><button :disabled="!i" @click="move(i,-1)">Naik</button><button :disabled="i===x.scenes.length-1" @click="move(i,1)">Turun</button></div>
</template></aside></div>
</template>
