<script setup>
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next'
defineOptions({inheritAttrs:false})
const props=defineProps({modelValue:String, min:String, required:Boolean, timed:Boolean})
const emit=defineEmits(['update:modelValue'])
const dialog=ref(), field=ref(), month=ref(new Date()), day=ref(''), hour=ref(0), minute=ref(0)
const pad=n=>String(n).padStart(2,'0')
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const dates=computed(()=>{
 const y=month.value.getFullYear(), m=month.value.getMonth()
 return Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>iso(new Date(y,m,i+1)))
})
const caption=computed(()=>month.value.toLocaleDateString('id-ID',{month:'long',year:'numeric'}))
function shift(n){month.value=new Date(month.value.getFullYear(),month.value.getMonth()+n,1)}
function open(){
 const value=props.modelValue||props.min||iso(new Date())
 day.value=value.slice(0,10)
 hour.value=Number(value.slice(11,13))
 minute.value=Number(value.slice(14,16))
 month.value=new Date(day.value+'T12:00:00')
 dialog.value.showModal()
}
function save(value){
 emit('update:modelValue',value)
 dialog.value.close()
 nextTick(()=>field.value.dispatchEvent(new Event('input',{bubbles:true})))
}
</script>
<template>
<span class="date-field">
  <button v-bind="$attrs" type="button" aria-haspopup="dialog" @click="open">
    <CalendarDays :size="18"/>{{ modelValue ? modelValue.slice(0,timed?16:10).replace('T',' ') : 'Pilih tanggal' }}
  </button>
  <input ref="field" class="sr-only" style="width:1px;height:1px;padding:0;border:0;min-height:0" tabindex="-1" aria-label="Tanggal" :value="modelValue" :required="required" @focus="$event.target.previousElementSibling.focus()">
  <Teleport to="body">
    <dialog ref="dialog" class="calendar-box" aria-label="Pilih tanggal">
      <form @submit.prevent="save(day+(timed?'T'+pad(hour)+':'+pad(minute):''))">
        <header>
          <button type="button" aria-label="Bulan sebelumnya" @click="shift(-1)"><ChevronLeft/></button>
          <strong aria-live="polite">{{caption}}</strong>
          <button type="button" aria-label="Bulan berikutnya" @click="shift(1)"><ChevronRight/></button>
        </header>
        <div class="days">
          <span v-for="d in ['Sen','Sel','Rab','Kam','Jum','Sab','Min']" :key="d">{{d}}</span>
          <button v-for="(d,i) in dates" :key="d" type="button" :style="i===0?{gridColumnStart:(new Date(d+'T12:00:00').getDay()+6)%7+1}:{}" :aria-pressed="day===d" :aria-label="d" :disabled="!!min&&d<min" @click="day=d">{{i+1}}</button>
        </div>
        <div v-if="timed" class="flex gap-3">
          <label>Jam<input v-model.number="hour" type="number" min="0" max="23" required></label>
          <label>Menit<input v-model.number="minute" type="number" min="0" max="59" required></label>
        </div>
        <footer>
          <button type="button" @click="dialog.close()">Batal</button>
          <button v-if="!required" type="button" @click="save('')">Kosongkan</button>
          <button class="apply" :disabled="!!min&&day<min">Terapkan</button>
        </footer>
      </form>
    </dialog>
  </Teleport>
</span>
</template>
<style scoped>
.date-field>button,.calendar-box input{display:flex;align-items:center;gap:.5rem;min-height:44px;padding:.5rem .75rem;width:100%;border:1px solid #8394b2;border-radius:.75rem;background:white;color:#142c51}
.calendar-box{margin:auto;border:2px solid #142c51;border-radius:1rem;box-shadow:0 4px #142c51;padding:.85rem;width:min(23rem,94vw);color:#142c51;max-height:90dvh}
.calendar-box::backdrop{background:#142c5166}
header,footer{display:flex;justify-content:space-between;align-items:center;gap:.25rem}
.days{display:grid;grid-template-columns:repeat(7,1fr);margin:.75rem 0;text-align:center;font-size:.88rem}
button{min-height:42px;font-weight:700;border-radius:.6rem}
header button,footer button{padding:.5rem}
button:hover{background:#e5efff}
button[aria-pressed=true]{background:#ffda55;border:2px solid #142c51}
button:disabled{opacity:.4}
footer{margin-top:1rem}
.calendar-box .apply{background:#1746ba;color:white}
</style>
