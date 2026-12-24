<script setup>
const c=inject('focusClock')
const p=c.prefs
const face=computed(()=>p.rest?'duduk-nobg':c.current?'belajar':c.done?'senang':'memandang')
const date=n=>new Date(n).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
onMounted(()=>{c.hidden=false})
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
<button class="primary" :disabled="c.busy||!Number.isInteger(p.minutes)||p.minutes<1||p.minutes>120" @click="c.send('start')">Mulai fokus</button>
<button @click="c.rest(5)">Jeda 5 menit</button><button @click="c.rest(15)">Jeda 15 menit</button>
</template></div>
<fieldset v-if="!c.active" class="space-y-3 text-left">
<div class="actions justify-center"><button v-for="n in [15,25,50]" :key="n" :class="{sun:p.minutes===n}" @click="p.minutes=n">{{n}} menit</button></div>
<label>Durasi sendiri (menit)<input v-model.number="p.minutes" type="number" min="1" max="120"></label>
<label>Kegiatan<select v-model="p.activity"><option v-for="a in ['Latihan Soal','Quiz Kilat','Bank Rumus','Kamus UTBK','Baca materi','Review kesalahan']" :key="a">{{a}}</option></select></label>
</fieldset>
<label class="!flex items-center text-left"><input v-model="p.auto" type="checkbox">Mulai otomatis setelah jeda sampai target tercapai</label>
<p class="text-sm">Pomodoro standar 25 menit. Jeda 5 menit, lalu 15 menit setiap empat sesi. Biarkan Matriq terbuka untuk mulai otomatis.</p>
</section>
<section class="learning-card space-y-4">
<h2>{{c.data.today/60000}} menit hari ini</h2>
<label>Target sesi harian<select v-model.number="p.goal"><option v-for="n in 16" :key="n">{{n}}</option></select></label>
<progress :value="c.data.sessions" :max="p.goal" class="w-full"/>
<p>{{c.data.sessions}} dari {{p.goal}} sesi · {{c.data.total/60000}} menit sejak awal</p>
<h2>Riwayat fokus</h2>
<p v-if="!c.data.history">Sesi akan tercatat saat waktunya habis.</p>
<p v-for="x in c.data.history?.slice(0,10)" :key="x.id" class="border-t pt-2">{{date(x.ended)}} WIB · {{x.activity}} · {{x.duration/60000}} menit</p>
<div class="actions"><button v-if="c.page" @click="c.send('summary',c.page-1)">Sebelumnya</button><button v-if="c.data.history?.length>10" @click="c.send('summary',c.page+1)">Berikutnya</button></div>
<NuxtLink to="/practice">Buka latihan</NuxtLink>
</section>
</div>
</template>
