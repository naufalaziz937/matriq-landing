<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { Bell, CheckCheck, Award, BookOpen, Circle, ClipboardList, ShieldCheck } from 'lucide-vue-next';
import { useNotificationsStore } from '~/stores/api/notifications';
import { useAuthStore } from '~/stores/api/auth';

const store = useNotificationsStore();
const auth = useAuthStore();
const { $appDialog } = useNuxtApp();
const route=useRoute()
const admin=computed(()=>Number(auth.user?.role)===1)
const open = ref(false);
const trigger = ref<HTMLButtonElement>();
const count = computed(() => store.unreadCount > 9 ? '9+' : String(store.unreadCount));
let timer: ReturnType<typeof setInterval> | undefined;
function timeAgo(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} jam lalu`;
  return new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}
function icon(type: string) { if (type === 'achievement_unlocked') return Award; if (type.includes('material')) return BookOpen; if (type.includes('question')) return ClipboardList; return ShieldCheck; }
async function select(item: any) {
  const celebrate = !item.is_read && item.type === 'achievement_unlocked' && Number(auth.user?.role) === 2;
  if (!item.is_read && !(await store.markAsRead(item.notification_id))) return;
  open.value = false;
  if (celebrate) await $appDialog.alert({ type: 'achievement', title: item.title, message: item.message, confirmText: 'Lihat Pencapaian' });
  if (item.action_url?.startsWith('/') && !item.action_url.startsWith('//')) await navigateTo(item.action_url);
}
watch(() => auth.token, token => { if (token) store.fetchNotifications(); else store.reset(); }, { immediate: true });
onMounted(() => { timer = setInterval(() => { if (auth.token) store.fetchNotifications(); else store.reset(); }, 90000); });
onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<template>
  <div class="relative">
    <button ref="trigger" type="button" :class="{'admin-icon':admin,lit:admin&&(open||route.path==='/inbox')}" class="relative rounded-full p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600 focus:outline-none" aria-label="Buka notifikasi" title="Buka notifikasi" :aria-expanded="open" @click="open = !open; if (open) store.fetchNotifications()">
      <Bell class="h-6 w-6" />
      <span v-if="admin&&store.unreadCount>0" class="admin-dot"><span class="sr-only">{{count}} belum dibaca</span></span><span v-else-if="store.unreadCount > 0" class="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-700 px-0.5 text-[10px] font-bold text-white ring-2 ring-white">{{ count }}</span>
    </button>
    <FlyoutPanel v-model="open" :anchor="trigger" :width="352" label="Notifikasi" class="mq-notifications">
      <div class="flex items-center justify-between border-b border-slate-100 pb-3">
        <h4 class="text-sm font-bold text-slate-900">Notifikasi</h4>
        <NuxtLink to="/inbox" class="text-xs font-bold text-blue-800 underline" @click="open=false">Lihat semua</NuxtLink>
        <button v-if="store.unreadCount" type="button" class="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline" @click="store.markAllAsRead()"><CheckCheck class="h-3.5 w-3.5" /> Tandai semua dibaca</button>
      </div>
      <div class="mt-3 max-h-64 space-y-1 overflow-y-auto">
        <MatriqSkeleton v-if="store.isLoading && !store.notifications.length" :rows="3"/>
        <div v-else-if="store.error" class="py-5 text-center text-xs text-red-600">{{ store.error }} <button class="ml-1 font-bold underline" @click="store.fetchNotifications()">Coba Lagi</button></div>
        <div v-else-if="!store.notifications.length" class="py-5 text-center"><p class="text-xs font-bold text-slate-700">Belum ada notifikasi</p><p class="mt-1 text-[11px] text-slate-500">Aktivitas dan pembaruan terbaru akan muncul di sini.</p></div>
        <button v-for="item in store.notifications" :key="item.notification_id" type="button" class="flex w-full gap-2 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50" :class="item.is_read ? '' : 'bg-blue-50/70'" @click="select(item)">
          <MatriqAvatar v-if="'author_photo' in item && typeof item.author_photo==='string'" :src="item.author_photo" :size="32"/><span v-else class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600"><component :is="icon(item.type)" class="h-4 w-4" /></span>
          <span class="min-w-0 flex-1 text-xs"><span class="flex items-center gap-1 font-bold text-slate-800"><Circle v-if="!item.is_read" class="h-2 w-2 fill-blue-600 text-blue-600" />{{ item.title }}</span><span class="mt-0.5 block text-[11px] leading-snug text-slate-500">{{ item.message }}</span><span class="mt-1 block text-[10px] text-slate-400">{{ timeAgo(item.created_at) }}</span></span>
        </button>
      </div>
    </FlyoutPanel>
  </div>
</template>
