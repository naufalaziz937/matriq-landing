<script setup>
import TutorPerformance from '~/components/analytics/TutorPerformance.vue';
import {onMounted,ref} from 'vue';
import {RefreshCw} from 'lucide-vue-next';
import {useAuthStore} from '~/stores/api/auth';
import {useTutorInsightsStore} from '~/stores/api/tutorInsights';
import {canAccessPage} from '~/utils/roles';
definePageMeta({layout:'default'});
const auth=useAuthStore(),store=useTutorInsightsStore(),ready=ref(false);
const period=ref('all')
useBoundFilters({period:[listChoice(['7d','30d','90d','1y','all'],'all'),period]},()=>store.fetchSection('student-insights',period.value))
onMounted(async()=>{auth.initializeAuth();if(!auth.token)return navigateTo('/login');const user=await auth.fetchCurrentUser();if(Number(user?.role)!==3||!canAccessPage(user?.role,'student-insights'))return navigateTo('/dashboard');ready.value=true;await store.fetchSection('student-insights',period.value);});
</script>
<template><div v-if="ready" class="mx-auto w-full max-w-[1450px] min-w-0 px-4 py-5 sm:px-6 lg:px-8"><header class="mb-5 flex items-center justify-between gap-3"><div><h1 class="font-headline-md text-headline-md">Student Insights</h1><p class="text-sm text-on-surface-variant">Performa siswa secara agregat pada soal Tutor.</p></div><button class="text-primary-container" aria-label="Muat ulang" @click="store.fetchSection('student-insights',store.period)"><RefreshCw class="h-4 w-4"/></button></header><p v-if="store.error" role="alert" class="mb-4 rounded-2xl bg-danger-soft p-3 text-danger-rose">{{ store.error }}</p><TutorPerformance v-model="period" section="student-insights" /></div></template>
