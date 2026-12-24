<script setup>
import {usePlanning} from '~/composables/usePlanning'
import {useAuthStore} from '~/stores/api/auth'
import {Download,Share2} from 'lucide-vue-next'
const {call,busy,error}=usePlanning('wrapped')
const auth=useAuthStore()
const periods={week:'Minggu ini',month:'Bulan ini',year:'Tahun ini',all:'Sejak awal'}
const period=ref('month'),data=ref(),index=ref(0),share=ref(false),canvas=ref(),theme=ref('Biru')
const chosen=ref([]),name=ref(false),problem=ref(''),supported=ref(false),mascot=shallowRef()
const themes={Biru:['#1746ba','#ffda55'],Kuning:['#ffda55','#163363'],Jingga:['#ff924a','#122b56']}
const metrics=computed(()=>{
 const d=data.value
 if(!d?.days)return []
 const top=d.subjects?.[0]
 return [
 ['days','Hari belajar',d.days,'Hari yang kamu isi dengan latihan, fokus, pertandingan, atau rekap tryout.'],
 ['answered','Soal terjawab',d.answered,'Dari semua sesi yang sudah dinilai, '+d.hits+' jawabanmu tepat.'],
 ['accuracy','Akurasi',d.answered?Math.round(d.hits*100/d.answered)+'%':null,'Dihitung dari jawaban yang tercatat dalam riwayat belajar.'],
 ['top','Subtes terfavorit',top?.subject,top?.n+' soal kamu kerjakan di sini.'],
 ['repaired','Soal diperbaiki',d.repaired,'Kamu kembali ke soal yang sempat salah dan menjawabnya dengan benar.'],
 ['minutes','Menit fokus',d.minutes,'Waktu dari sesi Matriq Focus yang kamu tuntaskan.'],
 ['quiz','Quiz Kilat selesai',d.quiz,'Sesi tanpa batas tidak masuk hitungan.'],
 ['games','Pertandingan',d.games,'Kamu meluangkan waktu untuk belajar bersama teman.'],
 ['badges','Lencana baru',d.badges,'Lihat pencapaianmu di halaman Achievement.'],
 ['xp','XP diperoleh',d.xp,'XP dari aktivitas yang tercatat selama periode ini.'],
 ['score','Skor tryout tertinggi',d.score,'Skor terbaik di rekap pribadimu.'],
 ['campus','Target kampus',d.campus,'Pilihan pertamamu saat ini.']
 ].filter(m=>m[2])
})
const slides=computed(()=>[['intro','Matriq Wrapped',periods[period.value],'Begini perjalanan belajarmu.'],...metrics.value.filter(m=>m[0]!=='campus'),['end','Sampai di sini','Satu langkah lagi','Pilih bagian perjalanan yang ingin kamu simpan.']])
const slide=computed(()=>slides.value[index.value])
const picked=computed(()=>metrics.value.filter(x=>chosen.value.includes(x[0])))
async function load(){
 index.value=0;data.value=null;share.value=false;name.value=false;problem.value=''
 const d=await call('summary',{period:period.value})
 data.value=d
 chosen.value=metrics.value.filter(m=>!['score','campus'].includes(m[0])).slice(0,4).map(m=>m[0])
}
function draw(){
 if(!canvas.value||!share.value)return
 const ctx=canvas.value.getContext('2d')
 const [bg,ink]=themes[theme.value]
 function text(v,x,y,size,color=ink,max=900){
 ctx.fillStyle=color;ctx.font='900 '+size+'px system-ui';ctx.fillText(String(v),x,y,max)
 }
 ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920)
 text('Matriq',80,150,84)
 text('Wrapped',72,330,176)
 text(periods[period.value],84,438,58)
 if(name.value)text(auth.user.nama,84,545,52,ink,548)
 if(mascot.value)ctx.drawImage(mascot.value,655,345,330,330)
 ctx.fillStyle='#142c51';ctx.fillRect(84,695,930,945)
 ctx.fillStyle='white';ctx.fillRect(66,674,930,945)
 picked.value.forEach((m,i)=>{
 const y=674+945*(i+.5)/picked.value.length
 text(m[1],120,y-20,43,'#33496e')
 text(m[2],117,y+75,90,'#153886',830)
 })
 text('UTBK   /   '+location.host,78,1810,52)
}
watch([picked,theme,name,share,mascot,canvas],draw,{flush:'post'})
async function output(native){
 problem.value=''
 if(!picked.value.length)return
 try{
 draw()
 const blob=await new Promise(resolve=>canvas.value.toBlob(resolve,'image/png'))
 if(!blob)throw Error()
 const file=new File([blob],'matriq-wrapped.png',{type:'image/png'})
 if(native){
 if(!navigator.canShare?.({files:[file]})){problem.value='Perangkat ini belum mendukung berbagi gambar. Unduh PNG dahulu.';return}
 await navigator.share({files:[file]})
 }else{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download=file.name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 }catch(e){if(e.name!=='AbortError')problem.value='Gambar belum tersimpan. Coba lagi.'}
}
onMounted(()=>{
 supported.value=!!navigator.share
 const img=new Image()
 img.onload=()=>{mascot.value=img}
 img.src='/mascot/senang.svg'
 load()
})
</script>
<template>
<section class="learning-card space-y-4">
<div class="actions justify-between">
<label>Periode (WIB)<select v-model="period" :disabled="busy" @change="load"><option v-for="(v,k) in periods" :key="k" :value="k">{{v}}</option></select></label>
<button v-if="data?.days&&!data.pending" class="sun" @click="share=!share">{{share?'Kembali ke cerita':'Buat kartu'}}</button>
</div>
<MatriqLoader v-if="busy"/>
<p v-else-if="error||data?.pending" role="status">{{error||'Masih ada riwayat yang perlu disinkronkan.'}} <button @click="load">Lanjutkan</button></p>
<div v-else-if="!data?.days" class="space-y-3">
<h2>Belum ada aktivitas pada periode ini</h2>
<p>Coba periode lain atau selesaikan latihan pertamamu.</p>
<NuxtLink to="/practice">Buka latihan</NuxtLink>
</div>
<template v-else-if="!share">
<div class="story" :class="['blue','gold','orange'][index%3]" tabindex="0" @keydown.left.prevent="index=Math.max(0,index-1)" @keydown.right.prevent="index=Math.min(slides.length-1,index+1)">
<progress aria-label="Urutan cerita" :value="index+1" :max="slides.length" class="w-full"/>
<div :key="index" aria-live="polite" class="learning-enter">
<h2>{{slide[1]}}</h2>
<strong>{{slide[2]}}</strong>
<p class="max-w-lg font-semibold">{{slide[3]}}</p>
<div v-if="slide[0]==='top'" class="mt-4 max-w-sm space-y-1">
<div v-for="s in data.subjects" :key="s.subject" class="grid grid-cols-[4rem_1fr] items-center">{{s.subject}}<progress :aria-label="s.subject" :max="data.subjects[0].n" :value="s.n" class="w-full"/></div>
</div>
</div>
<img :src="'/mascot/'+['memandang','senang','belajar'][index%3]+'.svg'" width="200" height="200" alt="" class="ml-auto max-h-40 object-contain">
</div>
<div class="actions justify-start pr-12">
<button :disabled="!index" @click="index--">Sebelumnya</button>
<span>{{index+1}} / {{slides.length}}</span>
<button v-if="index+1<slides.length" class="primary" @click="index++">Lanjut</button>
<button v-else class="sun" @click="share=true">Pilih statistik</button>
</div>
</template>
<div v-else class="grid gap-5 md:grid-cols-2">
<div class="space-y-3">
<h2>Isi kartu</h2>
<p class="text-sm">Pilih hingga empat statistik. Hanya yang terlihat di pratinjau akan masuk gambar.</p>
<label>Tema<select v-model="theme" aria-label="Tema"><option v-for="(_,k) in themes" :key="k">{{k}}</option></select></label>
<label class="!flex min-h-11 items-center"><input v-model="name" type="checkbox">Sertakan nama</label>
<label v-for="m in metrics" :key="m[0]" class="!flex min-h-11 items-center">
<input v-model="chosen" type="checkbox" :value="m[0]" :disabled="chosen.length>=4&&!chosen.includes(m[0])">{{m[1]}}
</label>
</div>
<div>
<canvas ref="canvas" aria-label="Pratinjau kartu Matriq" class="mx-auto w-full max-w-xs rounded-xl" width="1080" height="1920"/>
<div class="actions mt-4 justify-center">
<button :disabled="!picked.length" class="primary" @click="output(false)"><Download :size="18"/>Unduh PNG</button>
<button v-if="supported" :disabled="!picked.length" @click="output(true)"><Share2 :size="18"/>Bagikan</button>
</div>
<p v-if="problem" role="alert">{{problem}}</p>
</div>
</div>
</section>
</template>
<style scoped>
.story{padding:clamp(1rem,4vw,3rem);border:var(--ink-line);box-shadow:var(--press-shadow);border-radius:1.2rem;display:grid;gap:1.25rem;align-content:space-between;min-height:24rem;transition:background .3s}
.story strong{display:block;font-size:clamp(2.25rem,7vw,6rem);font-weight:900;line-height:1.05;letter-spacing:-.04em;margin:.7rem 0 1.4rem}
.story.blue{background:#1844af;color:white}
.story.blue strong{color:#ffda55}
.story.gold{background:#ffda55}
.story.orange{background:#ff9e58}
@media(prefers-reduced-motion:reduce){.story{transition:none}}
</style>
