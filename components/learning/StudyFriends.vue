<script setup>
import ChallengeMeter from './ChallengeMeter.vue'
import { useEngagement } from "~/composables/useEngagement"
import MatriqLoader from "~/components/MatriqLoader.vue"
const { scope, data, busy, message, send } = useEngagement("social")
const code = ref(""), group = ref(""), title = ref(""), goal = ref(20), days = ref(7)
const friends = computed(()=>data.value?.links?.filter(x=>x.status==="friends")||[])
const { $appDialog } = useNuxtApp()
const undo=ref()
async function action(op,person){
  undo.value=null
  if(await send(op,{code:person.code}) && op==='unfriend')undo.value=person
}
async function report(code){
  const reason = await $appDialog.input({
    title:'Laporkan masalah',message:'Jangan sertakan data pribadi.',
    input:{label:'Apa yang terjadi?',required:true,maxlength:500},confirmText:'Kirim laporan'
  })
  if(reason) send("report",{code,reason})
}
async function disable(){
  if(await $appDialog.confirm({title:'Nonaktifkan kode?',message:'Kamu akan keluar dari semua tim dan tantangan yang kamu buat akan ditutup.',confirmText:'Nonaktifkan'})) send("private")
}
function date(value){return new Date(value).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}
</script>
<template>
  <section v-if="!data?.unavailable" class="team learning-card my-4 text-sm">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-black">{{ scope==='admin'?'Moderasi belajar bersama':'Belajar bersama' }}</h2>
      <MatriqLoader v-if="busy" size="small" /><button v-else type="button" @click="send()">Perbarui</button>
    </header>
    <p role="status">{{ message }}</p>
    <fieldset v-if="data" :disabled="busy" class="min-w-0 space-y-3">
      <template v-if="scope==='admin'">
        <p v-if="!data.reports.length">Belum ada laporan terbuka.</p>
        <div v-for="r in data.reports" :key="r.code+r.created">
          <b>{{ r.code.slice(0,8) }}</b> · {{ r.reason }}
          <button type="button" @click="send(r.suspended?'resume':'suspend',{code:r.code})">{{ r.suspended?'Pulihkan akses':'Batasi akses sosial' }}</button>
          <button v-if="!r.suspended" type="button" @click="send('resolve',{code:r.code})">Tandai selesai</button>
        </div>
        <div v-for="g in data.groups" :key="g.id">{{ g.title }} · sampai {{ date(g.deadline) }}
          <button type="button" @click="send('close',{group:g.id})">Tutup tantangan</button>
        </div>
      </template>
      <template v-else-if="!data.open">
        <p>Aktifkan kode agar teman bisa mengirim permintaan. Nama tampilan, username, foto dan bio publik bagi pengunjung profil.</p>
        <button class="primary" @click="send('public')">Aktifkan kode teman</button>
      </template>
      <template v-else>
        <FriendToast v-if="undo" message="Pertemanan dihapus." undo :busy="busy" @close="undo=null" @undo="action('undo',undo)"/>
        <p>Kode temanmu <code>{{ data.code }}</code> <button @click="disable">Nonaktifkan</button></p>
        <form @submit.prevent="send('request',{code})">
          <label>Kode teman<input v-model.trim="code" required maxlength="36" /></label><button>Kirim permintaan</button>
        </form>
        <div v-for="person in data.links" :key="person.code">
          <b>{{ person.code.slice(0,8) }}</b> · {{ person.status==='friends'?'Teman':person.status==='blocked'?'Diblokir':person.outgoing?'Menunggu jawaban':'Permintaan baru' }}
          <FriendActions :status="person.status" :outgoing="person.outgoing" :busy="busy" @change="action($event,person)"/>
          <button @click="report(person.code)">Laporkan</button>
        </div>
        <p>Anggota tim melihat delapan karakter awal kode peserta. Setiap soal berbeda yang benar sejak bergabung dihitung sekali sehari, maksimal 30 per orang.</p>
        <form @submit.prevent="send('join',{group})">
          <label>Kode tantangan<input v-model.trim="group" required maxlength="36" /></label><button>Gabung</button>
        </form>
        <form @submit.prevent="send('create',{title,goal,days})">
          <label>Nama tantangan<input v-model.trim="title" minlength="3" maxlength="60" required /></label>
          <label>Target soal tim<input type="number" min="1" max="500" v-model.number="goal" required /></label>
          <label>Durasi (hari)<input type="number" min="1" max="14" v-model.number="days" required /></label>
          <button class="primary">Buat tantangan</button>
        </form>
        <article v-for="g in data.groups" :key="g.id" class="border-t py-3">
          <b>{{ g.title }}</b> · {{ date(g.starts) }} – {{ date(g.deadline) }}
          <template v-if="g.joined">
            <p>{{ g.members.join(' · ') }}</p>
            <p>{{ g.progress>=g.goal?'Target tercapai':g.ended?'Berakhir':'Sedang berjalan' }} · {{ g.progress }} / {{ g.goal }} soal benar</p>
            <ChallengeMeter label="Progres tim" :max="g.goal" :value="g.progress" />
            <template v-if="g.owner&&!g.ended">
              <p>Bagikan hanya kepada calon anggota <code>{{ g.id }}</code></p>
              <button v-for="f in friends.filter(f=>!g.members.includes(f.code.slice(0,8)))" :key="f.code" @click="send('invite',{code:f.code,group:g.id})">Undang {{ f.code.slice(0,8) }}</button>
            </template>
            <button v-if="g.ended||g.progress>=g.goal" @click="send('create',{title:g.title,goal:g.goal,days:Math.round((Date.parse(g.deadline)-Date.parse(g.starts))/86400000)})">Ulangi tantangan</button>
          </template>
          <button v-else @click="send('join',{group:g.id})">Terima undangan</button>
          <button @click="send('leave',{group:g.id})">{{ g.owner?'Tutup tantangan':g.joined?'Keluar dari tim':'Tolak undangan' }}</button>
        </article>
      </template>
    </fieldset>
  </section>
</template>
<style scoped>
.team{overflow-wrap:anywhere}
.team form{display:flex;flex-wrap:wrap;align-items:end;gap:.5rem}
.team label{font-weight:700;flex:1 1 10rem;min-width:0}
.team input,.team button{padding:8px;border:2px solid #182d55;border-radius:10px;min-height:42px}
.team input{display:block;width:100%;background:white}
.team button{background:#fff;font-weight:800;box-shadow:2px 2px #182d55;margin:4px}
.team button:hover{background:#ffda62}
.team .primary{background:#ffcb3a}
.team code{user-select:all;color:#16398d}
</style>
