<script setup>
import RichText from '~/components/practice/RichText.vue'
import MediaGallery from './MediaGallery.vue'
const props=defineProps({row:{type:Object,required:true}})
const a=ref(80), b=ref(100)
const labels={topic:'Topik',level:'Level',variables:'Variabel',conditions:'Syarat',standard:'Baku',nonstandard:'Tidak baku',synonym:'Sinonim',antonym:'Antonim',translation:'Terjemahan',example:'Contoh',usage:'Penggunaan',problem:'Contoh soal',solution:'Pembahasan',mistake:'Kesalahan umum',tip:'Cara mengingat'}
</script>
<template>
<div class="space-y-3">
<small>{{row.subject}} · {{row.category}} {{row.class}}</small>
<h2>{{row.title}}</h2>
<p v-if="row.notation" class="rounded-xl bg-amber-100 p-4 font-serif text-2xl"><RichText :text="row.notation" math/></p>
<p><RichText :text="row.meaning"/></p>
<MediaGallery :row="row"/>
<dl><template v-for="(label,k) in labels" :key="k"><template v-if="row[k]">
<dt class="mt-3 font-bold" :class="k==='mistake'?'text-orange-800':'text-blue-800'">{{k==='usage'&&row.notation?'Penyelesaian':label}}</dt><dd class="whitespace-pre-line"><RichText :text="row[k]"/></dd>
</template></template></dl>
<div v-if="props.row.title==='Perubahan persentase'" class="grid grid-cols-2 gap-3 rounded-xl bg-blue-50 p-4">
<label>Nilai awal<input v-model.number="a" min="1" type="number"></label>
<label>Nilai akhir<input v-model.number="b" type="number"></label>
<output class="col-span-2 font-bold">{{a>0&&typeof b==='number'?((b-a)*100/a).toLocaleString('id-ID',{maximumFractionDigits:2})+'%':'Isi nilai awal positif dan nilai akhir.'}}</output>
</div>
<a v-if="row.source?.startsWith('https://')" :href="row.source" target="_blank" rel="noopener noreferrer">Lihat sumber</a>
</div>
</template>
