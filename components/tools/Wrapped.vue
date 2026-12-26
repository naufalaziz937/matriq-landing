<script setup>
import {usePlanning} from '~/composables/usePlanning'
import {useAuthStore} from '~/stores/api/auth'
import Experience from '../wrapped/Experience.vue'
import {scenes} from '../wrapped/story'
const {call,error}=usePlanning('wrapped')
const {call:campaigns,error:problem}=usePlanning('campaign')
const auth=useAuthStore(),id=Number(useRoute().query.campaign)
const pending=ref(true),campaign=ref(),data=ref()
const story=computed(()=>data.value?scenes(data.value,campaign.value):[])
async function load(){
 pending.value=true
 try{
   const res=await campaigns('active',{id})
   campaign.value=res?.rows.find(c=>c.id===id&&(!c.banner||c.banner.destination==='wrapped'))
   if(campaign.value)data.value=await call('summary',{period:'month',campaign:id})
 }finally{pending.value=false}
}
onMounted(load)
</script>
<template>
<Experience v-if="story.length" :campaign="campaign" :story="story" :data="data" :user="auth.user"/>
<main v-else class="grid min-h-dvh place-items-center bg-blue-950 p-6 text-center text-white">
 <MatriqLoader v-if="pending" size="large" label="Menyiapkan cerita"/>
 <div v-else class="grid max-w-sm gap-5">
  <img src="/mascot/belajar.svg" alt="" class="mx-auto h-36">
  <h1 class="text-3xl font-black">Matriq Wrapped</h1>
  <p>{{problem||error||(!campaign?'Kampanye sudah berakhir atau belum tayang.':'Belum ada catatan untuk cerita ini. Mulai dengan satu sesi latihan, lalu cek lagi saat periodenya masih berjalan.')}}</p>
  <button v-if="problem||error" @click="load">Coba lagi</button>
  <NuxtLink v-else-if="campaign" to="/practice" class="font-bold text-yellow-300">Mulai latihan</NuxtLink>
  <NuxtLink to="/dashboard">Kembali ke dashboard</NuxtLink>
 </div>
</main>
</template>
