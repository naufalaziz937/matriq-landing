<script setup>
import LearningReport from '~/components/learning/LearningReport.vue'
import { defineAsyncComponent, onMounted, ref } from 'vue';
const AdminAnalyticsPage = defineAsyncComponent(() => import('~/components/analytics/AdminAnalyticsPage.vue'));
const UserAnalyticsPage = defineAsyncComponent(() => import('~/components/analytics/UserAnalyticsPage.vue'));
import { useAuthStore } from '~/stores/api/auth';
import { canAccessPage } from '~/utils/roles';
definePageMeta({ layout: 'default' });
const auth = useAuthStore(), role = ref(null);
onMounted(async () => {
  auth.initializeAuth();
  if (!auth.token) return navigateTo('/login');
  const user = await auth.fetchCurrentUser();
  if (!canAccessPage(user?.role, 'analytics')) return navigateTo('/dashboard');
  role.value = Number(user.role);
});
</script>
<template>
  <div>
  <Suspense v-if="role === 1 || role === 2">
    <component :is="role === 1 ? AdminAnalyticsPage : UserAnalyticsPage" />
    <template #fallback><div class="mx-auto my-6 h-64 max-w-7xl animate-pulse rounded-3xl bg-slate-200" /></template>
  </Suspense>
  <div v-else class="mx-auto max-w-7xl p-6"><div class="h-64 animate-pulse rounded-3xl bg-slate-200" /></div>
    <LearningReport v-if="role===1" class="mx-auto my-6 max-w-7xl"/>
  </div>
</template>
