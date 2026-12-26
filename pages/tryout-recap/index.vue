<script setup>
import { defineAsyncComponent, onMounted, ref } from 'vue';
const AdminRecapPage = defineAsyncComponent(() => import('~/components/tryout-recap/AdminRecapPage.vue'));
const UserRecapPage = defineAsyncComponent(() => import('~/components/tryout-recap/UserRecapPage.vue'));
import { useAuthStore } from '~/stores/api/auth';
import { canAccessPage } from '~/utils/roles';
definePageMeta({ layout: 'default' });
const auth = useAuthStore();
const role = ref(null);
onMounted(async () => {
  auth.initializeAuth();
  if (!auth.token) return navigateTo('/login');
  const user = await auth.fetchCurrentUser();
  if (!canAccessPage(user?.role, 'tryout-recap')) return navigateTo('/dashboard');
  role.value = Number(user.role);
});
</script>
<template>
  <div v-if="role" class="mx-auto flex max-w-7xl justify-end px-4 pt-4"><NuxtLink class="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white" to="/tryout-recap/online">Tryout Online →</NuxtLink></div>
  <Suspense v-if="role === 1 || role === 2">
    <component :is="role === 1 ? AdminRecapPage : UserRecapPage" />
    <template #fallback><div class="mx-auto my-6 h-64 max-w-7xl animate-pulse rounded-3xl bg-slate-200" /></template>
  </Suspense>
  <div v-else class="mx-auto max-w-7xl p-6"><div class="h-64 animate-pulse rounded-3xl bg-slate-200" /></div>
</template>
