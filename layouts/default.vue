<script setup lang="ts">
import { computed, provide, ref, shallowRef, watch } from "vue";
import Sidebar from "~/components/layout/Sidebar.vue";
import TopNavbar from "~/components/layout/TopNavbar.vue";
import FloatingSupport from "~/components/layout/FloatingSupport.vue";

import MobileBottomNavigation from "~/components/layout/MobileBottomNavigation.vue";
import { useAuthStore } from "~/stores/api/auth";
import { getMenuByRole, canAccessPage } from "~/utils/roles";
import { appShellKey, type PageShellActions } from "~/composables/useAppShell";

const authStore = useAuthStore();
const route = useRoute();
const isSidebarOpen = ref(false);
const searchQuery = ref("");
const actions = shallowRef<PageShellActions>({});
provide(appShellKey, { actions, searchQuery });
const currentUser = computed(() => authStore.user as { role: string | number } | null || undefined);
// Dashboard middleware restores local credentials before hydration. Wait for
// mount before rendering the role-specific navigation on a direct visit.
const navigationReady = ref(route.path !== '/dashboard');
onMounted(() => { navigationReady.value = true; });

watch(() => route.fullPath, () => { isSidebarOpen.value = false; });

function handleSearch(query: string) {
  searchQuery.value = query;
  actions.value.search?.(query);
}

async function handleNavigate(name: string) {
  const item = getMenuByRole(authStore.user?.role).find((item) => item.name === name);
  if (!item) return;
  isSidebarOpen.value = false;
  // Keep dashboard's existing modal actions until standalone pages are available.
  if (name === "home" || Number(authStore.user?.role) === 1 || item.path !== "/dashboard") {
    await navigateTo(item.path);
  } else if (actions.value.navigate) {
    actions.value.navigate(name);
  } else {
    await navigateTo({ path: "/dashboard", query: { menu: name } });
  }
}

async function openAiParser() {
  if (!canAccessPage(authStore.user?.role, 'question.ai-import')) return;
  if (actions.value.openAiParser) actions.value.openAiParser();
  else await navigateTo({ path: "/dashboard", query: { action: "import" } });
}
</script>

<template>
  <div class="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans antialiased selection:bg-blue-600 selection:text-white" :class="{ 'learning-shell': currentUser && (Number(currentUser.role) !== 2 || route.path !== '/dashboard'), 'staff-shell': [1, 3].includes(Number(currentUser?.role)) }" @keydown.esc="isSidebarOpen = false">
    <Sidebar
      v-if="navigationReady"
      :is-open="isSidebarOpen"
      @navigate="handleNavigate"
      @close="isSidebarOpen = false"
    />
    <div class="flex min-h-screen min-w-0 flex-col lg:ml-[260px]">
      <TopNavbar
        v-if="navigationReady"
        v-model:search-query="searchQuery"
        :user="currentUser"
        @search="handleSearch"
        @open-ai-parser="openAiParser"
        @toggle-sidebar="isSidebarOpen = !isSidebarOpen"
      />
      <main :class="{ 'admin-content': Number(currentUser?.role) === 1, 'member-ui': [2, 3].includes(Number(currentUser?.role)) }" class="w-full min-w-0 flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-0">
        <RuntimeAnnouncement />
        <AcademicCountdown />
        <slot />
      </main>
    </div>
    <MobileBottomNavigation @navigate="handleNavigate" />
    <FloatingSupport v-if="navigationReady && [2, 3].includes(Number(currentUser?.role))" />

  </div>
</template>

<style src="~/assets/css/admin.css"></style>
