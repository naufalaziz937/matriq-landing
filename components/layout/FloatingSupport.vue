<script setup>
import { useAuthStore } from '~/stores/api/auth';
import { useSupportSettingsStore } from '~/stores/api/supportSettings';
const store = useSupportSettingsStore();
const auth = useAuthStore();
const route = useRoute();
const open = ref(false);
const now = ref(new Date());
const settings = computed(() => store.general);
const allowed = computed(() => {
  if (settings.value.support_enabled === false || !store.loaded) return false;
  const surface = settings.value.support_surface;
  if (store.system.maintenance_mode && route.path !== '/login') return Boolean(store.system.maintenance_support);
  if (['/login','/register'].includes(route.path)) return surface === 'Login dan maintenance';
  if (surface === 'Login dan maintenance') return false;
  return surface === 'Siswa' ? Number(auth.user?.role) === 2 :
    surface === 'Tutor' ? Number(auth.user?.role) === 3 : [1,2,3].includes(Number(auth.user?.role));
});
const inHours = computed(() => {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now.value);
  const get = key => parts.find(part => part.type === key)?.value;
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const day = days.indexOf(get('weekday'));
  const time = get('hour') + ':' + get('minute');
  const start = settings.value.support_opens, end = settings.value.support_closes;
  const allowedDay = index => settings.value.support_days === 'Setiap hari' || (index > 0 && (index < 6 || settings.value.support_days === 'Senin–Sabtu'));
  if (!start || !end || start === end) return false;
  if (start < end) return allowedDay(day) && time >= start && time < end;
  return (allowedDay(day) && time >= start) || (allowedDay((day + 6) % 7) && time < end);
});
const links = computed(() => {
  let number = store.whatsapp.replace(/\D/g,'');
  if (number.startsWith('0')) number = '62' + number.slice(1);
  const instagram = /^[A-Za-z0-9._]{1,30}$/.test(store.instagram) ? 'https://www.instagram.com/' + store.instagram : store.instagram;
  return [
    ['WhatsApp', /^[1-9]\d{7,14}$/.test(number) ? 'https://wa.me/' + number + '?text=' + encodeURIComponent(settings.value.support_message || '') : ''],
    ['Email', settings.value.support_email && 'mailto:' + settings.value.support_email],
    ['Instagram', instagram?.startsWith('https://www.instagram.com/') || instagram?.startsWith('https://instagram.com/') ? instagram : ''],
    ['Pusat bantuan', settings.value.support_help],
  ].filter(([,href]) => href);
});
watch(() => route.path, () => { open.value = false; });
let timer;
onMounted(() => { timer = setInterval(() => { now.value = new Date(); }, 30000); });
onUnmounted(() => clearInterval(timer));
</script>

<template>
  <div v-if="allowed" class="floating-support">
    <button type="button" class="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-40 rounded-full bg-blue-700 px-4 py-2 text-sm font-bold text-white shadow-lg lg:bottom-5" :aria-expanded="open" @click="open = true">Bantuan</button>
    <Teleport to="body">
      <div v-if="open" class="fixed inset-0 z-[90] grid place-items-center bg-slate-950/50 p-3" @click.self="open = false">
        <section v-app-modal="() => open = false" role="dialog" aria-modal="true" aria-labelledby="help-title" class="flex max-h-[85dvh] w-full max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-xl">
          <header class="shrink-0 bg-blue-50 px-4 py-3"><h2 id="help-title" class="font-bold text-blue-950">{{ settings.support_name }}</h2></header>
          <div class="min-h-0 overflow-y-auto break-words p-4 text-sm">
            <img src="/mascot/belajar.svg" alt="" class="h-14 w-14">
            <p class="mt-2 font-semibold text-blue-950">{{ inHours ? 'Dalam jam operasional' : 'Di luar jam operasional' }}</p>
            <p>{{ settings.support_days }} · {{ settings.support_opens }}–{{ settings.support_closes }} WIB</p>
            <p class="my-2">{{ inHours ? settings.support_welcome : settings.support_offline }}</p>
            <div class="flex flex-wrap gap-2">
              <a v-for="[label,href] in links" :key="label" :href="href" target="_blank" rel="noopener noreferrer" class="rounded-xl bg-amber-50 px-3 py-2 font-semibold text-blue-900">{{ label }}</a>
              <p v-if="!links.length">Kanal kontak belum tersedia.</p>
            </div>
          </div>
          <footer class="shrink-0 border-t p-3 text-right"><button type="button" class="rounded-xl border px-3 py-2 text-sm" @click="open = false">Tutup</button></footer>
        </section>
      </div>
    </Teleport>
  </div>
</template>
