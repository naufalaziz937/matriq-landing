<script setup>
import { useAuthStore } from '~/stores/api/auth';
import { useSupportSettingsStore } from '~/stores/api/supportSettings';
const store = useSupportSettingsStore();
const auth = useAuthStore();
const route = useRoute();
const visible = computed(() => Number(auth.user?.role) === 2 && ['/dashboard','/study-plan','/roadmap'].includes(route.path) && store.general.snbt_countdown !== false && !!store.general.snbt_exam_date);
const dates = computed(() => [
  ['Pendaftaran dibuka',store.general.snbt_registration_start],
  ['Pendaftaran ditutup',store.general.snbt_registration_end],
  ['Ujian dimulai',store.general.snbt_exam_date],
  ['Ujian selesai',store.general.snbt_end],
  ['Pengumuman hasil',store.general.snbt_result],
].filter(([,value]) => value));
const day = value => Date.parse(value + 'T00:00:00+07:00');
const now = ref(new Date());
const today = computed(() => day(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(now.value)));
const remaining = computed(() => Math.max(0,Math.ceil((day(store.general.snbt_exam_date) - today.value)/86400000)) || 0);
const message = computed(() => remaining.value ? store.general.snbt_before :
  today.value > day(store.general.snbt_end || store.general.snbt_exam_date) ? store.general.snbt_after : 'Periode ujian berlangsung.');
let timer;
onMounted(() => { timer = setInterval(() => { now.value = new Date(); }, 30000); });
onUnmounted(() => clearInterval(timer));
</script>
<template>
  <section v-if="visible" class="mx-4 mt-3 flex min-w-0 items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-3 text-sm">
    <img src="/mascot/belajar.svg" alt="" class="h-12 w-12 shrink-0">
    <div class="min-w-0">
      <h2 class="font-bold text-blue-950">{{ store.general.snbt_period }} {{ store.general.active_snbt_year }}</h2>
      <p><strong v-if="remaining">{{ remaining }} hari · </strong>{{ message }}</p>
      <details class="mt-1"><summary>Jadwal WIB</summary><dl class="grid gap-1"><div v-for="[label,value] in dates" :key="label"><dt class="inline">{{ label }} </dt><dd class="inline font-semibold">{{ value }}</dd></div></dl></details>
    </div>
  </section>
</template>
