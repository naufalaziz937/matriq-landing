<script setup>
import Focus from '~/components/tools/Focus.vue'
import Collection from '~/components/tools/Collection.vue'
import {useAuthStore} from '~/stores/api/auth'
import PageHero from '~/components/learning/PageHero.vue'
import Library from '~/components/tools/Library.vue'
definePageMeta({layout:'default'})
const auth=useAuthStore(),route=useRoute()
const student=computed(()=>Number(auth.user?.role)===2)
const tabs=computed(()=>({formula:'Bank Rumus',word:'Kamus UTBK',...(student.value?{saved:'Koleksi Saya',focus:'Matriq Focus'}:{})}))
const tab=computed(()=>Object.hasOwn(tabs.value,String(route.query.tab))?String(route.query.tab):'formula')
</script>
<template>
<div v-if="auth.user" class="learning-page study-tools">
<PageHero :title="tabs[tab]" :description="tab==='focus'?'Pilih kegiatan dan sisihkan waktu untuk satu sesi.':tab==='saved'?'Buka lagi materi dan soal yang kamu simpan.':student?'Cari materi, lihat contoh, lalu coba satu soal.':'Periksa contoh dan sumber sebelum mengajukan materi.'">
</PageHero>
<nav aria-label="Alat belajar" class="grid grid-cols-2 gap-2 md:flex"><NuxtLink v-for="(label,k) in tabs" :key="k" :aria-current="k===tab?'page':undefined" :to="{path:'/tools',query:{tab:k}}">{{label}}</NuxtLink></nav>
<Library v-if="['formula','word'].includes(tab)" :key="route.fullPath" :tab="tab" />
<Collection v-if="tab==='saved'"/>
<Focus v-if="tab==='focus'"/>
</div>
</template>
<style>
.study-tools{display:grid;gap:1rem;min-width:0;overflow-wrap:anywhere;color:var(--learn-ink)}
.study-tools :is(button,a:not(.plain)){display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:44px;padding:.45rem .85rem;border:var(--ink-line);border-radius:.75rem;background:white;font-size:.9rem;font-weight:750;box-shadow:0 2px var(--learn-ink);transition:transform .15s}
.study-tools :is(button,a):active{transform:translateY(2px)}
.study-tools :is(button,a):hover{background:#ffedd5}
.study-tools a[aria-current],.study-tools button.sun{background:var(--action-yellow)}
.study-tools button.primary{background:var(--learn-primary);color:white}
.study-tools button:disabled{opacity:.55}
.study-tools :is(input:not([type=checkbox],[type=range]),textarea,select){width:100%;min-width:0;min-height:44px;border:1px solid #71819a;border-radius:.65rem;background:white;padding:.55rem;font-weight:500}
.study-tools label{display:grid;gap:.25rem;font-size:.9rem;font-weight:700;min-width:0}
.study-tools .actions{display:flex;align-items:center;gap:.65rem;flex-wrap:wrap}
.study-tools h2{font-size:1.3rem;font-weight:850}
.study-tools :is(article,section){min-width:0}
.study-tools summary{cursor:pointer;padding:.7rem 0;font-weight:800}
</style>
