<script setup>
import {FileUp,FileDown,Plus} from 'lucide-vue-next'
const library=ref(null)
const manage=computed(()=>['formula','word'].includes(tab.value)&&[1,3].includes(Number(auth.user?.role)))
const Campaigns=defineAsyncComponent(()=>import('~/components/tools/Campaigns.vue'))
import '~/assets/css/study-tools.css'
import Focus from '~/components/tools/Focus.vue'
const Collection=defineAsyncComponent(()=>import('~/components/tools/Collection.vue'))
import {useAuthStore} from '~/stores/api/auth'
import PageHero from '~/components/learning/PageHero.vue'
import Library from '~/components/tools/Library.vue'
definePageMeta({layout:'default'})
const auth=useAuthStore(),route=useRoute()
const student=computed(()=>Number(auth.user?.role)===2)
const tabs=computed(()=>({formula:'Bank Rumus',word:'Kamus UTBK',...(Number(auth.user.role)===1?{campaign:'Special Events'}:{}),...(student.value?{saved:'Koleksi Saya',focus:'Matriq Focus'}:{})}))
const tab=computed(()=>Object.hasOwn(tabs.value,String(route.query.tab))?String(route.query.tab):'formula')
</script>
<template>
<div v-if="auth.user" class="learning-page study-tools" :class="{'reference-page':['formula','word'].includes(tab)}">
<header v-if="manage" class="flex flex-wrap items-center justify-between gap-3">
  <h1 class="text-2xl font-extrabold">{{tabs[tab]}}</h1>
  <div class="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
    <BankAction :disabled="!library?.ready" @click="library.openSheet('import')"><FileUp class="size-4"/>Impor {{tab==='word'?'Kamus':'Rumus'}}</BankAction>
    <BankAction :disabled="!library?.ready" @click="library.openSheet('export')"><FileDown class="size-4"/>Ekspor {{tab==='word'?'Kamus':'Rumus'}}</BankAction>
    <BankAction primary :disabled="!library?.ready" @click="library.create()"><Plus class="size-4"/>Tambah {{tab==='word'?'Istilah':'Rumus'}}</BankAction>
  </div>
</header>
<PageHero v-else :title="tabs[tab]" :description="tab==='campaign'?'Atur banner, jadwal tayang, dan cerita Wrapped siswa.':tab==='focus'?'Pilih kegiatan dan sisihkan waktu untuk satu sesi.':tab==='saved'?'Buka lagi materi dan soal yang kamu simpan.':student?'Cari materi, lihat contoh, lalu coba satu soal.':'Periksa contoh dan sumber sebelum mengajukan materi.'">
</PageHero>
<nav aria-label="Alat belajar" class="grid grid-cols-2 gap-2 md:flex"><NuxtLink v-for="(label,k) in tabs" :key="k" :aria-current="k===tab?'page':undefined" :to="{path:'/tools',query:{tab:k}}">{{label}}</NuxtLink></nav>
<Library ref="library" v-if="['formula','word'].includes(tab)" :key="route.fullPath" :tab="tab" />
<Collection v-if="tab==='saved'"/>
<Focus v-if="tab==='focus'"/>
<Campaigns v-if="tab==='campaign'"/>
</div>
</template>
<style scoped>
.reference-page{grid-template-columns:minmax(0,1fr)}
</style>
