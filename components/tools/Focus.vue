<script setup>
const c=inject('focusClock')
const p=c.prefs
const face=computed(()=>p.rest?'duduk-nobg':c.current?'belajar':c.done?'senang':'memandang')
const date=n=>new Date(n).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const strict=ref(false),panel=ref(),notice=ref(''),permission=ref('')
const valid=computed(()=>[p.short,p.long,p.minutes].every(n=>Number.isInteger(n)&&n>=1&&n<=120))
async function sound(){
 if(!p.notify)return
 try{
 if(!('Notification' in window)||await Notification.requestPermission()!=='granted')throw Error()
 permission.value='Suara mengikuti pengaturan notifikasi perangkat.'
 }catch{p.notify=false;permission.value='Notifikasi tidak tersedia atau izin ditolak.'}
}
function warn(){
 if(!strict.value||!c.current?.anchor)return
 notice.value='Kamu sempat keluar dari layar fokus.'
 if(p.pauseOnLeave&&!c.busy)c.send('pause')
}
function visibility(){if(document.hidden)warn()}
function screen(){if(!document.fullscreenElement)warn()}
async function enter(){
 strict.value=true;notice.value=''
 await nextTick()
 panel.value?.focus()
 if(document.fullscreenEnabled)try{await panel.value.requestFullscreen()}catch{}
}
function exit(){
 strict.value=false
 if(document.fullscreenElement===panel.value&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
async function start(){
 if(p.strict)enter()
 await c.send('start')
 if(!c.current)exit()
}
watch(strict,v=>{const root=document.getElementById('__nuxt');if(root)root.inert=v})
onMounted(()=>{c.hidden=false;document.addEventListener('visibilitychange',visibility);document.addEventListener('fullscreenchange',screen)})
onBeforeUnmount(()=>{exit();const root=document.getElementById('__nuxt');if(root)root.inert=false;document.removeEventListener('visibilitychange',visibility);document.removeEventListener('fullscreenchange',screen)})
</script>
<template>
<MatriqLoader v-if="c.busy"/>
<p v-if="c.error" role="alert">{{c.error}} <button @click="c.send()">Coba lagi</button></p>
<div v-if="c.data" class="grid gap-4 lg:grid-cols-2">
<section class="learning-card space-y-4 text-center">
<img :key="face" :src="'/mascot/'+face+'.svg'" alt="" width="144" height="144" class="learning-enter mx-auto h-36 object-contain">
<h2 role="status">{{p.rest?'Waktunya istirahat':c.current?c.current.activity:c.done?'Sesi selesai!':'Siap belajar?'}}</h2>
<div role="timer" class="text-6xl font-black tabular-nums tracking-tight text-blue-900">{{c.time}}</div>
<div class="actions justify-center">
<button v-if="p.rest" @click="c.rest(0)">Lewati istirahat</button>
<template v-else-if="c.current">
<button class="sun" :disabled="c.busy" @click="c.send(c.current.anchor?'pause':'resume')">{{c.current.anchor?'Jeda':'Lanjutkan'}}</button>
<button :disabled="c.busy" @click="c.send('reset')">Reset</button>
</template>
<template v-else>
<button class="primary" :disabled="c.busy||!valid" @click="start">Mulai fokus</button>
<button @click="c.rest(p.short)">Jeda {{p.short}} menit</button><button @click="c.rest(p.long)">Jeda {{p.long}} menit</button>
</template></div>
<fieldset v-if="!c.active" class="space-y-3 text-left">
<div class="actions justify-center"><button v-for="n in [15,25,50]" :key="n" :class="{sun:p.minutes===n}" @click="p.minutes=n;p.short=n===50?10:5">{{n}} menit</button></div>
<label>Mode fokus<select v-app-select v-model="p.strict"><option :value="false">Normal</option><option :value="true">Fokus ketat</option></select></label>
<label v-if="p.strict" class="!flex"><input type="checkbox" v-model="p.pauseOnLeave">Jeda saat pindah tab atau keluar layar penuh</label>
<div class="grid grid-cols-2 gap-2"><label>Jeda pendek<input type="number" min="1" max="120" v-model.number="p.short"></label><label>Jeda panjang<input type="number" min="1" max="120" v-model.number="p.long"></label></div>
<label>Durasi sendiri (menit)<input v-model.number="p.minutes" type="number" min="1" max="120"></label>
<label>Kegiatan<select v-app-select v-model="p.activity"><option v-for="a in ['Latihan Soal','Quiz Kilat','Bank Rumus','Kamus UTBK','Baca materi','Review kesalahan']" :key="a">{{a}}</option></select></label>
</fieldset>
<label class="!flex items-center text-left"><input v-model="p.auto" type="checkbox">Mulai otomatis setelah jeda sampai target tercapai</label>
<button v-if="c.current" @click="enter">Buka layar fokus</button>
<label class="!flex"><input type="checkbox" v-model="p.notify" @change="sound">Suara notifikasi perangkat</label>
<p role="status">{{permission}}</p>
<p class="text-sm">Jeda panjang setiap empat sesi. Biarkan Matriq terbuka untuk mulai otomatis.</p>
</section>
<section class="learning-card space-y-4">
<h2>{{c.data.today/60000}} menit hari ini</h2>
<label>Target sesi harian<select v-app-select v-model.number="p.goal"><option v-for="n in 16" :key="n">{{n}}</option></select></label>
<progress :value="c.data.sessions" :max="p.goal" class="w-full"/>
<p>{{c.data.sessions}} dari {{p.goal}} sesi · {{c.data.total/60000}} menit sejak awal</p>
<h2>Riwayat fokus</h2>
<p v-if="!c.data.history">Sesi akan tercatat saat waktunya habis.</p>
<p v-for="x in c.data.history?.slice(0,10)" :key="x.id" class="border-t pt-2">{{date(x.ended)}} WIB · {{x.activity}} · {{x.duration/60000}} menit</p>
<MatriqPagination v-if="c.page||c.data.history?.length>10" :page="c.page+1" :size="10" :count="Math.min(10,c.data.history?.length||0)" :more="c.data.history?.length>10" @change="c.send('summary',$event-1)"/>
<NuxtLink to="/practice">Buka latihan</NuxtLink>
</section>
</div>
<Teleport to="body">
<section v-if="strict" ref="panel" tabindex="-1" class="strict-view study-tools" aria-label="Fokus ketat">
<div class="mx-auto max-w-lg space-y-5">
<img class="mx-auto h-40" :src="'/mascot/'+face+'.svg'" alt="">
<h2>{{p.rest?'Istirahat':c.current?.activity||'Sesi selesai'}}</h2>
<div role="timer" class="text-7xl font-black tabular-nums">{{c.time}}</div>
<progress v-if="c.current" class="w-full" :max="c.current.duration" :value="c.current.duration-c.remaining" aria-label="Waktu fokus"/>
<p v-if="notice||c.error" role="alert">{{c.error||notice}}</p>
<div class="actions justify-center">
<template v-if="c.current"><button class="sun" :disabled="c.busy" @click="notice='';c.send(c.current.anchor?'pause':'resume')">{{c.current.anchor?'Jeda':'Lanjutkan'}}</button>
<button :disabled="c.busy" @click="c.send('reset')">Akhiri sesi</button></template>
<button v-if="p.rest" @click="c.rest(0)">Lewati istirahat</button>
<button @click="exit">Keluar mode fokus</button>
</div></div>
</section>
</Teleport>
</template>
<style>.strict-view{position:fixed;inset:0;z-index:200;display:grid;place-items:center;overflow:auto;background:#e5efff;padding:1rem;text-align:center}body:has(.strict-view){overflow:hidden}body:has(.strict-view) .support-dial{display:none}</style>
