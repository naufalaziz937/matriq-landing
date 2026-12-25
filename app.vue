<template>
  <ClientOnly>
    <button class="skip-main" type="button" @click="skip">Lewati navigasi ke konten utama</button>
    <aside v-if="$matriqPwa.offline || ($matriqPwa.waiting && !$matriqPwa.protectedSession)" class="sticky top-0 z-50 bg-amber-100 p-2 text-center text-sm font-bold text-blue-950" role="status">
      <span v-if="$matriqPwa.offline">Koneksi terputus. Tetap di halaman ini dan periksa kirimanmu saat kembali online.</span>
      <template v-else>Versi baru tersedia. Simpan pekerjaanmu dahulu.
        <button class="rounded-lg border-2 border-blue-950 px-3 py-2" @click="$matriqPwa.update()">Muat versi baru</button>
      </template>
    </aside>
    <div
      v-if="!authStore.isAuthInitialized"
      class="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6"
      role="status"
      aria-live="polite"
    >
      <div class="flex flex-col items-center gap-5 text-center">
        <img
          src="/mascot/logo-teks.svg"
          alt="MatrIQ"
          class="h-16 w-auto object-contain"
        >
        <template v-if="authStore.restoreFailed">
          <p class="font-semibold text-blue-950">Sesi belum bisa diperiksa. Periksa koneksi lalu coba lagi.</p>
          <button type="button" class="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white" @click="retrySession">Coba lagi</button>
        </template>
        <MatriqLoader v-else size="large" label="Menyiapkan MatrIQ" />
      </div>
    </div>

    <section v-else-if="maintenance" class="grid min-h-screen place-items-center bg-blue-50 p-4 text-center">
      <div class="w-full max-w-lg rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
        <img src="/mascot/belajar.svg" alt="" class="mx-auto mb-3 h-24 w-24">
        <h1 class="text-2xl font-bold text-blue-950">{{ settings.system.maintenance_title }}</h1>
        <p class="mt-2 break-words">{{ settings.system.maintenance_message }}</p>
        <p v-if="settings.system.maintenance_countdown && settings.system.maintenance_end" class="mt-3 rounded-xl bg-amber-50 p-2">Estimasi {{ settings.system.maintenance_end.replace('T',' ') }} WIB · {{ maintenanceMinutes }} menit tersisa</p>
        <NuxtLink to="/login" class="mt-4 inline-block rounded-xl border px-3 py-2 text-sm font-bold text-blue-700">Masuk</NuxtLink>
      </div>
    </section>
    <NuxtLayout v-else>
      <p v-if="settings.system.maintenance_pending" role="status" class="mx-4 mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">Maintenance dijadwalkan pada {{ settings.system.maintenance_start.replace('T',' ') }} WIB.</p>
      <section v-if="hiddenFeature" class="mx-auto max-w-xl rounded-2xl border bg-white p-5">
        <h1 class="font-bold text-blue-950">Fitur sedang dinonaktifkan</h1>
        <NuxtLink to="/dashboard" class="text-blue-700 underline">Kembali ke dashboard</NuxtLink>
      </section>
      <NuxtPage v-else />
    </NuxtLayout>

    <FloatingSupport v-if="maintenance ? settings.system.maintenance_support : route.meta.layout === false" />
    <AppDialogHost />
    <MotionLayer />
    <aside v-if="focusClock.active&&!focusClock.onPage&&!focusClock.hidden" class="fixed left-1/2 top-2 z-40 flex -translate-x-1/2 items-center rounded-full border-2 border-blue-950 bg-yellow-300 px-3 font-bold text-blue-950 shadow-sm">
      <NuxtLink class="flex min-h-11 items-center gap-2 whitespace-nowrap" to="/tools?tab=focus">{{focusClock.prefs.rest?'Jeda':focusClock.current?.anchor?'Fokus':'Dijeda'}} {{focusClock.time}}</NuxtLink>
      <button class="size-11" aria-label="Sembunyikan timer" @click="focusClock.hidden=true">×</button>
    </aside>

    <template #fallback>
      <div
        class="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6"
        role="status"
        aria-label="Menyiapkan MatrIQ"
      ><MatriqLoader size="large" label="Menyiapkan MatrIQ" />
      </div>
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
import { useAuthStore } from "~/stores/api/auth";
import AppDialogHost from "~/components/ui/AppDialogHost.vue";
import { useFocusClock } from "~/composables/useFocusClock";
import FloatingSupport from "~/components/layout/FloatingSupport.vue";
import { useSupportSettingsStore } from "~/stores/api/supportSettings";
import { featureVisible } from "~/utils/featureVisibility";

function retrySession() { window.location.reload(); }
function skip() {
  const target = document.querySelector<HTMLElement>('main') || document.querySelector<HTMLElement>('h1, form, [role="status"]')
  if (!target) return
  target.tabIndex = -1
  target.focus()
  scrollToContent(target)
}
const authStore = useAuthStore();
const focusClock = useFocusClock();
provide('focusClock', focusClock);
const route = useRoute();
const settings = useSupportSettingsStore();
const now = ref(Date.now());
const maintenanceMinutes = computed(() => Math.max(0, Math.ceil((Date.parse(settings.system.maintenance_end + ':00+07:00') - now.value) / 60000)) || 0);
const hiddenFeature = computed(() => !/^\/practice\/session\/[^/]+$/.test(route.path) && !featureVisible(settings.users,route.path,authStore.user?.role));
const maintenance = computed(() => settings.system.maintenance_mode && Number(authStore.user?.role) !== 1 &&
  route.path !== '/login' && !/^\/practice\/session\/[^/]+$/.test(route.path));
watch([() => authStore.token, () => route.path], () => { void settings.fetchOnce(); }, {immediate:import.meta.client});
let timer: ReturnType<typeof setInterval>;
function refreshVisibleSettings() {
  if (document.visibilityState !== 'visible') return;
  now.value = Date.now();
  void settings.fetchOnce();
}
onMounted(() => {
  timer = setInterval(refreshVisibleSettings, 30000);
  document.addEventListener('visibilitychange', refreshVisibleSettings);
});
onUnmounted(() => {
  clearInterval(timer);
  document.removeEventListener('visibilitychange', refreshVisibleSettings);
});
useHead(() => ({
  titleTemplate: (title) => title ? title.replaceAll('MatrIQ',settings.name) : settings.name,
  meta: settings.general.app_tagline ? [{name:'description',content:settings.general.app_tagline}] : [],
  link: [{key:'matriq-favicon',rel:'icon',href:settings.general.app_favicon || '/favicon.ico',type:'image/x-icon'}],
}));
</script>

<style src="~/assets/css/member.css"></style>
