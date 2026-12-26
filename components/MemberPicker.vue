<script setup>
import { CalendarDays, Clock3, ChevronLeft, ChevronRight, X } from 'lucide-vue-next';

const props = defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'date' },
  min: String,
  required: Boolean,
  compact: Boolean,
});
const model = defineModel({ type: String, default: '' });
const open = ref(false);
const selected = ref('');
const hour = ref('');
const minute = ref('');
const cursor = ref(new Date());
const pad = value => String(value).padStart(2, '0');
const key = date => [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
const display = date => new Date(date + 'T12:00:00').toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' });
const month = computed(() => cursor.value.toLocaleDateString('id-ID', { month:'long', year:'numeric' }));
const offset = computed(() => (cursor.value.getDay() + 6) % 7);
const days = computed(() => Array.from({ length: new Date(cursor.value.getFullYear(), cursor.value.getMonth()+1, 0).getDate() },
  (_, index) => key(new Date(cursor.value.getFullYear(), cursor.value.getMonth(), index+1))));
const time = computed(() => props.type === 'time');
const caption = computed(() => !model.value ? 'Pilih ' + props.label.toLowerCase() : time.value ? model.value.slice(0,5) : display(model.value));
function move(step) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth()+step, 1);
}
function show() {
  if (time.value) {
    [hour.value, minute.value] = (model.value || '00:00').split(':');
  } else {
    selected.value = model.value && (!props.min || model.value >= props.min) ? model.value : '';
    const start = selected.value || props.min || key(new Date());
    cursor.value = new Date(start.slice(0,7)+'-01T12:00:00');
  }
  open.value = true;
}
function apply() {
  model.value = time.value ? hour.value + ':' + minute.value : selected.value;
  open.value = false;
}
</script>

<template>
  <button type="button" :aria-label="label + ', ' + caption" aria-haspopup="dialog" :aria-expanded="open"
    class="flex min-h-11 min-w-0 items-center justify-between gap-2 rounded-xl border border-soft-blue bg-surface-container-low font-normal tabular-nums hover:border-blue-500"
    :class="compact ? 'px-2 text-xs' : 'mt-1 w-full px-3 text-sm'" @click="show">
    {{ caption }} <component v-if="!compact" :is="time ? Clock3 : CalendarDays" class="size-4 shrink-0 text-blue-700" aria-hidden="true" />
  </button>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[110] grid place-items-center bg-slate-900/50 p-2" @click.self="open=false">
      <section role="dialog" aria-modal="true" :aria-label="label" v-app-modal="() => open=false"
        class="app-dialog-frame w-full max-w-sm rounded-2xl bg-white text-sm text-slate-800 shadow-xl">
        <header class="flex items-center justify-between gap-2">
          <h2 class="text-base font-bold">{{ label }}</h2>
          <button type="button" aria-label="Tutup pemilih" @click="open=false"><X class="size-5" /></button>
        </header>
        <div v-if="time" class="app-dialog-body grid grid-cols-2 gap-3">
          <label>Jam<select v-app-select v-model="hour" aria-label="Jam"><option v-for="n in 24" :key="n" :value="pad(n-1)">{{ pad(n-1) }}</option></select></label>
          <label>Menit<select v-app-select v-model="minute" aria-label="Menit"><option v-for="n in 60" :key="n" :value="pad(n-1)">{{ pad(n-1) }}</option></select></label>
        </div>
        <div v-else class="app-dialog-body">
          <div class="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Bulan sebelumnya" class="grid size-11 place-items-center rounded-xl hover:bg-blue-50" @click="move(-1)"><ChevronLeft class="size-4" /></button>
            <strong aria-live="polite">{{ month }}</strong>
            <button type="button" aria-label="Bulan berikutnya" class="grid size-11 place-items-center rounded-xl hover:bg-blue-50" @click="move(1)"><ChevronRight class="size-4" /></button>
          </div>
          <div class="grid grid-cols-7 text-center tabular-nums">
            <span v-for="day in ['Sen','Sel','Rab','Kam','Jum','Sab','Min']" :key="day" class="pb-2 text-xs font-semibold text-slate-600">{{ day }}</span>
            <button v-for="(day,index) in days" :key="day" type="button" :style="!index ? {gridColumnStart: offset+1} : undefined"
              :aria-label="display(day)" :aria-pressed="selected===day" :disabled="!!min && day<min" @click="selected=day"
              class="min-h-11 rounded-lg disabled:opacity-40" :class="selected===day ? 'bg-blue-700 font-bold text-white' : 'enabled:hover:bg-blue-50'">{{ index+1 }}</button>
          </div>
        </div>
        <footer>
          <button v-if="!required" type="button" class="mr-auto min-h-11 px-2" @click="model=''; open=false">Kosongkan</button>
          <button type="button" class="min-h-11 rounded-xl border border-soft-blue px-3" @click="open=false">Batal</button>
          <button type="button" :disabled="!time && !selected" class="min-h-11 rounded-xl bg-blue-700 px-4 font-semibold text-white disabled:opacity-50" @click="apply">Pilih</button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
