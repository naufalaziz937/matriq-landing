<template>
  <header
    class="relative z-30 flex min-h-20 flex-wrap items-center gap-3 bg-[#F8FAFC]/95 px-4 py-3 backdrop-blur sm:px-6 lg:flex-nowrap lg:px-8"
    data-purpose="top-navigation" :class="{personal}"
  >
    <button
      type="button"
      class="hidden shrink-0 rounded-xl bg-white p-2.5 text-slate-600 shadow-sm ring-1 ring-slate-200 hover:text-blue-600"
      aria-label="Buka menu navigasi"
      @click="$emit('toggle-sidebar')"
    >
      <Menu class="h-5 w-5" />
    </button>

    <nav v-if="personal" aria-label="Navigasi profil" class="flex items-center gap-2">
      <button type="button" title="Kembali" aria-label="Kembali" class="back" @click="back"><ArrowLeft :size="18"/></button>
      <NuxtLink to="/dashboard" aria-label="Beranda MatrIQ"><img src="/mascot/logo-teks.svg" class="size-11" alt="MatrIQ"/></NuxtLink>
    </nav>
    <GlobalSearch :class="{'personal-search':personal}" @search="emit('search',$event)" :compact="personal || route.path==='/friends'" />

    <!-- Right Header Actions (AI Parser, Notification & Profile) -->
    <div class="ml-auto flex min-w-0 items-center gap-1 sm:gap-2 lg:gap-4">
      <!-- Database & AI Parser Action Badges -->
      <button
        v-if="!personal && role!==1 && canImport"
        @click="$emit('open-ai-parser')"
        class="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-sm hover:shadow-md hover:scale-105 transition-all"

      >
        <Sparkles class="w-3.5 h-3.5 text-amber-300" />
        <span>Simulasi Impor AI</span>
      </button>

      <NuxtLink v-if="role === 2" to="/analytics" :aria-label="`${streakDays} Hari streak belajar`" class="inline-flex min-h-10 items-center gap-1 rounded-full px-1 text-xs font-bold text-blue-700"><Flame class="h-3.5 w-3.5 text-orange-500" />{{ streakDays }}<span aria-hidden="true" class="hidden sm:inline">Hari</span></NuxtLink>
      <NuxtLink v-if="!personal && (role === 2 || role === 3)" to="/classroom" aria-label="Classroom" title="Classroom" class="classroom-link">
        <GraduationCap :size="21" aria-hidden="true" />
      </NuxtLink>

      <NuxtLink v-if="role===1" to="/moderation" title="Moderasi Konten" aria-label="Moderasi Konten" class="admin-icon" :class="{lit:route.path==='/moderation'}">
        <ShieldAlert :size="21"/><span v-if="Number(moderation.summary.pending_review)>0" class="admin-dot"><span class="sr-only">Menunggu tinjauan</span></span>
      </NuxtLink>
      <button v-if="role===1" :aria-expanded="compose" aria-haspopup="dialog" type="button" title="Kirim notifikasi" aria-label="Kirim notifikasi" class="admin-icon" :class="{lit:compose}" @click="compose=true;delivery=''"><Send :size="20"/></button>
      <NotificationPopover />
      <LazyNotificationComposer v-if="compose&&role===1" @close="compose=false" @saved="sent"/>
      <Teleport to="body"><div v-if="delivery" data-mq-toast role="status" class="fixed left-1/2 top-4 z-[120] -translate-x-1/2 rounded-xl border-2 bg-white p-3 shadow-lg">{{delivery}}</div></Teleport>

      <!-- Profile Chip -->
      <div class="relative">
        <button
          ref="profileButton"
          type="button"
          @click="showProfileMenu = !showProfileMenu"
          class="flex items-center gap-3 pl-2 pr-1 cursor-pointer group select-none"
          :aria-expanded="showProfileMenu"
          aria-label="Buka menu profil"
        >
          <MatriqAvatar :src="currentUser?.foto_profile" :name="displayName" />
          <div class="text-left hidden sm:block">
            <h4
              class="text-sm font-bold text-slate-800 leading-tight group-hover:text-blue-600 transition-colors"
            >
              {{ displayName }}
            </h4>
            <p class="text-xs text-slate-600 font-medium">
              {{ profileSubtitle }}
            </p>
          </div>
          <ChevronDown
            class="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-transform"
            :class="{ 'rotate-180': showProfileMenu }"
          />
        </button>

        <!-- Profile Menu Dropdown -->
        <FlyoutPanel v-model="showProfileMenu" :anchor="profileButton" label="Menu profil" class="mq-profile">
          <NuxtLink to="/profile"><UserCircle :size="18" /> Profil Saya</NuxtLink>
          <NuxtLink v-if="role === 2" to="/friends?tab=search"><UserSearch :size="18" /> Cari Teman</NuxtLink>
          <NuxtLink v-if="role === 2" to="/history"><Swords :size="18"/> Riwayat Pertandingan</NuxtLink>
          <hr class="my-1">
          <NuxtLink to="/account"><Settings :size="18" /> Pengaturan</NuxtLink>
          <label v-if="role === 2" class="flex min-h-10 cursor-pointer items-center gap-2 px-3 text-xs font-semibold">
            <MatriqSwitch v-model="shortcuts" /> Pintasan kuis dan latihan
          </label>
          <p class="px-3 pb-1 pt-2 text-xs font-bold">Tema</p>
          <ThemeSelector />
          <hr class="my-2">
          <button type="button" class="text-red-600 hover:bg-red-50" @click="handleLogout" :disabled="authStore.loggingOut">
            <LogOut :size="18" /> Keluar
          </button>
        </FlyoutPanel>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const profileButton = ref<HTMLButtonElement>()
const shortcuts=useState('study-keys', () => true)
import { computed, onMounted, ref, watch } from "vue";
import {
  X,
  Flame,
  ArrowLeft, Swords, GraduationCap, UserSearch, Settings,
  ChevronDown,
  Sparkles, Send, ShieldAlert,
  UserCircle,
  LogOut,
  Menu,
} from "lucide-vue-next";
import { useAdminModerationStore } from '~/stores/api/adminModeration'
import { useAuthStore } from "~/stores/api/auth";
import { useUserDashboardStore } from "~/stores/api/userDashboard";
import { canAccessPage, getRoleLabel } from "~/utils/roles";
import NotificationPopover from "~/components/layout/NotificationPopover.vue";

const props = defineProps<{
  personal?: boolean;
  user?: {
    name?: string;
    nama?: string;
    role?: string | number;
    class_level?: string;
    avatar_initial?: string;
    foto_profile?: string | null;
    target?: { pilihan?: { program?: string; campus?: string }[]; program?: string; campus?: string; target_score?: number };
    profile?: {
      kelas?: string;
    };
  };
}>();

const authStore = useAuthStore();

const emit = defineEmits<{
  (e: "search", query: string): void;
  (e: "open-ai-parser"): void;
  (e: "toggle-sidebar"): void;
}>();

const route = useRoute();
watch(() => route.fullPath, () => {
  showProfileMenu.value = false;
});
const showProfileMenu = ref(false);

const currentUser = computed(() => authStore.user || props.user);
const displayName = computed(
  () => currentUser.value?.nama || currentUser.value?.name || "Pengguna",
);
const compose=ref(false),delivery=ref('')
let dismiss: ReturnType<typeof setTimeout>
function sent(message:string){
 compose.value=false
 delivery.value=message
 clearTimeout(dismiss)
 dismiss=setTimeout(()=>{delivery.value=''},4000)
 if(route.path==='/broadcasts') window.dispatchEvent(new Event('mq-broadcast'))
}
onBeforeUnmount(()=>clearTimeout(dismiss))
const role = computed(() => Number(currentUser.value?.role));
const moderation=useAdminModerationStore()
function checkQueue(){
 if(role.value===1&&authStore.token&&!document.hidden) moderation.fetchSummary().catch(()=>{})
}
let poll:ReturnType<typeof setInterval>
onMounted(()=>{
 checkQueue()
 poll=setInterval(checkQueue,60000)
 document.addEventListener('visibilitychange',checkQueue)
})
watch(role,checkQueue)
onBeforeUnmount(()=>{clearInterval(poll);document.removeEventListener('visibilitychange',checkQueue)})
const canImport = computed(() => canAccessPage(role.value, "question.ai-import"));
const dashboardStore = useUserDashboardStore();
const initialStreak = ref<number | null>(null);
const streakDays = computed(() => dashboardStore.stats?.streak_days ?? initialStreak.value ?? '–');
const displayRole = computed(() => getRoleLabel(role.value));
const displayClass = computed(() => currentUser.value?.profile?.kelas || currentUser.value?.class_level || "");
const profileSubtitle = computed(() => role.value === 2 && displayClass.value ? `${displayRole.value} · ${displayClass.value}` : displayRole.value);
const router=useRouter()
function back(){
  if (typeof history.state?.back==='string' && history.state.back.startsWith('/')) router.back()
  else navigateTo(route.path==='/showcase'?'/profile':'/dashboard')
}
async function handleLogout() {
  if (authStore.loggingOut) return;
  showProfileMenu.value = false;
  await authStore.logout();
}

onMounted(async () => {
  await authStore.restoreAuth();

  if (authStore.isAuthenticated && !authStore.loggingOut) {
    if (role.value === 2 && route.path !== '/dashboard' && !dashboardStore.stats) {
      const token = authStore.token;
      const result = await $fetch<{data:{streak_days:number}}>('/user/dashboard/streak', {
        baseURL: useRuntimeConfig().public.apiBase,
        headers: { Authorization: 'Bearer ' + token },
        retry: 0, timeout: 10000
      }).catch(() => null);
      if (authStore.token === token && result) initialStreak.value = result.data.streak_days;
    }
  }
});
</script>
<style scoped>
header.personal{margin:auto;flex-wrap:nowrap;gap:.75rem;border-bottom:2px solid var(--learn-border);background:var(--learn-surface);padding-inline:max(1rem,calc((100vw - 992px)/2))}
.back{display:grid;place-items:center;border-radius:12px;border:2px solid #151b45;color:#151b45;background:#ffc443;box-shadow:2px 2px #151b45;width:40px;height:40px}
.back:hover{transform:translateY(-1px)}
.back:active{box-shadow:none;transform:translate(2px,2px)}
@media(max-width:550px){header.personal{padding:.6rem .7rem;gap:.3rem;min-height:68px}.personal nav{gap:.3rem}.personal :deep(.personal-search){display:contents}.personal :deep(.personal-search>button){display:none}.personal [aria-label="Buka menu profil"]{gap:.25rem;padding-left:0}}
</style>
<style>
html body [data-purpose=top-navigation] .admin-icon{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;color:var(--learn-ink)!important;border:2px solid transparent;border-radius:12px;transition:background .14s,transform .14s,box-shadow .14s}
html body [data-purpose=top-navigation] .admin-icon:hover{background:var(--learn-blue);transform:translateY(-1px)}
html body [data-purpose=top-navigation] .admin-icon.lit{background:#ffc443!important;border-color:#151b45!important;color:#151b45!important;box-shadow:2px 3px #151b45!important}
html body [data-purpose=top-navigation] .admin-icon.lit svg{color:#151b45!important}
html body [data-purpose=top-navigation] .admin-icon:active{transform:translate(2px,2px);box-shadow:none!important}
html body [data-purpose=top-navigation] .admin-icon .admin-dot{position:absolute;top:0;right:0;width:11px;height:11px;border:2px solid white;border-radius:50%;background:#d42143!important}
@media(max-width:480px){header.personal:has(.admin-icon){gap:4px;padding-inline:6px}header.personal:has(.admin-icon) nav{gap:2px}header.personal:has(.admin-icon) .admin-icon{width:35px}}
</style>
