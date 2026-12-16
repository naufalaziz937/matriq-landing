<script setup>
import { useAuthStore } from '~/stores/api/auth';
import { useSupportSettingsStore } from '~/stores/api/supportSettings';
const store = useSupportSettingsStore();
const route = useRoute();
const auth = useAuthStore();
const dismissed = ref([]);
const fingerprint = item => JSON.stringify(item ?? {});
const announcement = computed(() => store.data.announcements?.find(item =>
  !dismissed.value.includes(fingerprint(item)) && (item.placement !== 'Banner dashboard' || route.path === '/dashboard')));
const key = computed(() => JSON.stringify(announcement.value ?? {}));
const show = computed(() => announcement.value && dismissed.value !== key.value &&
  (announcement.value.placement !== 'Banner dashboard' || route.path === '/dashboard'));
function dismiss() {
  dismissed.value = [...dismissed.value, key.value].slice(-50);
  sessionStorage.setItem('matriq-announcement-v2-' + auth.user?.user_id,JSON.stringify(dismissed.value));
}
watch(() => auth.user?.user_id, () => {
  if (import.meta.client) {
    try { dismissed.value = JSON.parse(sessionStorage.getItem('matriq-announcement-v2-' + auth.user?.user_id) || '[]'); }
    catch { dismissed.value = []; }
  }
}, {immediate:true});
</script>
<template>
  <div v-if="show && announcement.placement !== 'Modal'" role="status" class="mx-4 mt-3 flex flex-wrap items-center gap-3 break-words rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-950" :class="{ 'bg-amber-100': ['Penting','Peringatan','Maintenance'].includes(announcement.kind) }">
    <strong>{{ announcement.title }}</strong><span>{{ announcement.message }}</span>
    <a v-if="announcement.url && announcement.cta" :href="announcement.url" rel="noopener noreferrer" class="font-bold underline">{{ announcement.cta }}</a>
    <button v-if="announcement.dismiss" type="button" class="ml-auto rounded-lg border bg-white px-2 py-1" @click="dismiss">Tutup</button>
  </div>
  <Teleport to="body">
    <div v-if="show && announcement.placement === 'Modal'" class="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 p-4">
      <section v-app-modal="announcement.dismiss ? dismiss : undefined" role="dialog" aria-modal="true" aria-labelledby="announcement-title" class="flex max-h-[85dvh] w-full max-w-md flex-col rounded-3xl bg-white shadow-xl">
        <header class="shrink-0 p-4"><h2 id="announcement-title" class="font-bold text-blue-950">{{ announcement.title }}</h2></header>
        <p class="min-h-0 overflow-y-auto break-words px-4 py-2">{{ announcement.message }}</p>
        <footer class="flex shrink-0 flex-wrap gap-3 p-4">
          <a v-if="announcement.cta && announcement.url" :href="announcement.url" class="font-bold text-blue-700 underline">{{ announcement.cta }}</a>
          <button v-if="announcement.dismiss" type="button" class="rounded-xl border px-2 py-1" @click="dismiss">Tutup</button>
          <button v-else type="button" class="rounded-xl border px-2 py-1" @click="dismissed = [...dismissed,key]">Lanjutkan</button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
