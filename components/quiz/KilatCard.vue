<script setup>
import KilatPrompt from "./KilatPrompt.vue";
import { studyKey } from "~/utils/studyKeys";
const options = ref(null);
const shortcuts=useState('study-keys', () => true)
const props = defineProps({ card: Object, locked: Boolean });
const emit = defineEmits(["answer", "flip"]);
const input = ref(""),
  dx = ref(0),
  drag = ref(false),
  exit = ref(0);
const binary = computed(() => ["swipe", "bool"].includes(props.card.type));
const order = ref([...props.card.options]),
  matches = ref(props.card.options.map(() => ""));
let x, y, pointer, last, velocity;
const selectedRow = ref(null);
const activePair = ref(0);
function pair(i, value) {
  if (props.locked) return;
  const existing = matches.value.indexOf(value);
  if (existing >= 0) matches.value[existing] = "";
  matches.value[i] = value;
  activePair.value = matches.value.indexOf("");
  nextTick(() =>
    document
      .querySelector(
        ".deck.match button[aria-expanded=true], .deck.match .check-pairs:not(:disabled)",
      )
      ?.focus({ preventScroll: true }),
  );
}
const hint = {
  swipe: "Geser ke arah jawaban",
  bool: "Benar atau salah?",
  choice: "Pilih satu jawaban",
  sort: "Susun sesuai urutan",
  match: "Pilih pasangan untuk bagian yang disorot",
  calc: "Hitung cepat",
  fill: "Lengkapi jawaban",
  flash: "Ingat dulu, lalu balik kartu",
};
function begin(e) {
  if (
    !binary.value ||
    props.locked ||
    !e.isPrimary ||
    e.button !== 0 ||
    e.target.closest("button")
  )
    return;
  x = e.clientX;
  last = e.timeStamp;
  velocity = 0;
  y = e.clientY;
  pointer = e.pointerId;
  e.currentTarget.setPointerCapture(pointer);
  drag.value = true;
}
function move(e) {
  if (!drag.value || e.pointerId !== pointer) return;
  if (Math.abs(e.clientY - y) > Math.abs(e.clientX - x) + 35) return reset();
  if (e.clientX - x !== dx.value) {
    velocity = (e.clientX - x - dx.value) / Math.max(8, e.timeStamp - last);
    last = e.timeStamp;
    dx.value = e.clientX - x;
  }
}
function reset() {
  drag.value = false;
  dx.value = 0;
}
function release(e) {
  if (!drag.value || e.pointerId !== pointer) return;
  move(e);
  if (!drag.value) return;
  const d = dx.value;
  reset();
  if (
    Math.abs(d) >= Math.min(95, e.currentTarget.clientWidth * 0.24) ||
    (Math.abs(d) > 32 &&
      d * velocity > 0 &&
      Math.abs(velocity) > 0.65 &&
      e.timeStamp - last < 80)
  )
    pick(d > 0 ? 1 : 0);
}
function pick(i) {
  if (!props.locked && props.card.options[i] != null) {
    if (binary.value) exit.value = i ? 1 : -1;
    emit("answer", props.card.options[i]);
  }
}
watch(
  () => props.locked,
  (v) => {
    if (!v) exit.value = 0;
  },
);
function key(e) {
  if (props.locked || !options.value || !options.value.getClientRects().length) return;
  const key = studyKey(e);
  if (!key || (e.target.closest?.('button') && !options.value.contains(e.target))) return;
  const buttons = [...options.value.querySelectorAll('button')];
  let i = /^[1-5]$/.test(key) ? Number(key)-1 : 'ABCDE'.indexOf(key);
  if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) {
    const current = buttons.indexOf(document.activeElement);
    const step = ['ArrowLeft','ArrowUp'].includes(key) ? -1 : 1;
    i = current < 0 ? (binary.value && step > 0 ? 1 : 0) : (current+step+buttons.length)%buttons.length;
  }
  if (!buttons[i]) return;
  e.preventDefault();
  buttons[i].focus();
}
onMounted(() => window.addEventListener("keydown", key));
onUnmounted(() => window.removeEventListener("keydown", key));
function swap(i, j) {
  order.value.splice(j, 0, ...order.value.splice(i, 1));
}
</script>
<template>
  <section class="deck" :class="card.type" :aria-busy="locked">
    <article
      :class="{ binary, drag }"
      :style="{
        transform:
          'translateX(' +
          (exit ? exit * 115 + '%' : dx + 'px') +
          ') rotate(' +
          (exit ? exit * 16 : dx / 17) +
          'deg)',
        opacity: exit ? 0 : 1,
      }"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="reset"
      @lostpointercapture="reset"
    >
      <p class="hint">{{ hint[card.type] }}</p>
      <img
        width="320"
        height="176"
        v-if="card.media"
        :src="card.media"
        alt="Ilustrasi soal"
        draggable="false"
        class="max-h-44 mx-auto object-contain"
      />
      <strong
        v-if="binary && Math.abs(dx) > 30"
        class="stamp"
        :class="{ right: dx > 0 }"
        >{{ card.options[Number(dx > 0)] }}</strong
      >
      <KilatPrompt :text="card.q" />
      <div
        v-if="binary || card.type === 'choice'"
        ref="options"
        class="options"
        :class="{ two: binary }"
      >
        <button
          v-for="(o, i) in card.options"
          :key="o"
          :disabled="locked"
          :aria-keyshortcuts="shortcuts ? 'ABCDE'[i] : undefined"
          @keydown.enter="$event.repeat && $event.preventDefault()"
          :class="{ lit: binary && (i ? dx > 45 : dx < -45) }"
          @click="pick(i)"
        >
          <b>{{ 'ABCDE'[i] }}</b> {{ o }}
        </button>
      </div>
      <p v-if="binary || card.type === 'choice'" class="hint text-sm">{{ shortcuts ? 'Huruf atau panah untuk memilih, Enter untuk menjawab.' : 'Tab untuk memilih, Enter untuk menjawab.' }}</p>
      <template v-else-if="card.type === 'flash'">
        <button v-if="!card.back" :disabled="locked" @click="emit('flip')">
          Balik kartu ↻
        </button>
        <div v-else class="flip">
          <strong>{{ card.back }}</strong>
          <p>{{ card.why }}</p>
          <small>Nilai pemahamanmu · tanpa poin</small>
          <button
            v-for="(s, i) in ['Belum paham', 'Agak paham', 'Sudah paham']"
            :key="s"
            :disabled="locked"
            @click="emit('answer', String(i + 1))"
          >
            {{ s }}
          </button>
        </div>
      </template>
      <template v-else-if="card.type === 'match'">
        <div class="pairs">
          <button
            v-for="(left, i) in card.options"
            :key="i"
            :disabled="locked"
            :aria-expanded="activePair === i"
            @click="activePair = i"
          >
            <b>{{ left }}</b><span>{{ matches[i] || "Pilih pasangan" }}</span>
          </button>
        </div>
        <fieldset class="pairs" v-if="activePair >= 0" :disabled="locked">
          <legend>
            Pasangan untuk <b>{{ card.options[activePair] }}</b>
          </legend>
          <button
            v-for="(o, j) in card.pairs"
            :key="j"
            :aria-pressed="matches[activePair] === o"
            @click="pair(activePair, o)"
          >
            {{ o }}
            <small v-if="matches.includes(o) && matches[activePair] !== o"
              >Pindahkan dari {{ card.options[matches.indexOf(o)] }}</small
            >
          </button>
        </fieldset>
        <button
          class="check-pairs"
          :disabled="locked || matches.includes('')"
          @click="emit('answer', matches.join('|'))"
        >
          Periksa pasangan
        </button>
      </template>
      <template v-else-if="card.type === 'sort'">
        <div
          v-for="(o, i) in order"
          :key="o"
          class="row"
          draggable="true"
          @dragstart="selectedRow = i"
          @dragend="selectedRow = null"
          @dragover.prevent
          @drop.prevent="!locked && selectedRow != null && swap(selectedRow, i)"
        >
          <span>{{ i + 1 }}. {{ o }}</span
          ><button
            :disabled="locked || !i"
            :aria-label="'Naik ' + o"
            @click="swap(i, i - 1)"
          >
            ↑</button
          ><button
            :disabled="locked || i === order.length - 1"
            :aria-label="'Turun ' + o"
            @click="swap(i, i + 1)"
          >
            ↓
          </button>
        </div>
        <button :disabled="locked" @click="emit('answer', order.join('|'))">
          Periksa urutan
        </button>
      </template>
      <form
        v-else
        @submit.prevent="
          !locked && input.trim() && emit('answer', input.trim())
        "
      >
        <label
          >{{ card.type === "calc" ? "Hasil perhitungan" : "Jawabanmu"
          }}<input
            v-model="input"
            :inputmode="card.type === 'calc' ? 'decimal' : 'text'"
            aria-label="Jawaban"
            placeholder="Ketik jawabanmu"
            required
            maxlength="800"
        /></label>
        <div v-if="card.type === 'calc'" class="pad">
          <button
            v-for="n in [
              '7',
              '8',
              '9',
              '4',
              '5',
              '6',
              '1',
              '2',
              '3',
              ',',
              '0',
              '⌫',
            ]"
            type="button"
            :key="n"
            :disabled="locked"
            :aria-label="n === '⌫' ? 'Hapus digit terakhir' : n"
            @click="input = n === '⌫' ? input.slice(0, -1) : input + n"
          >
            {{ n }}
          </button>
          <button
            type="button"
            @click="
              input = input.startsWith('-') ? input.slice(1) : '-' + input
            "
          >
            ±
          </button>
        </div>
        <button :disabled="locked || !input.trim()">Periksa jawaban</button>
      </form>
    </article>
  </section>
</template>
<style scoped>
.deck {
  position: relative;
  isolation: isolate;
  margin: 24px auto 36px;
  max-width: 580px;
}
.deck.swipe:before,
.deck.bool:before,
.deck.swipe:after,
.deck.bool:after {
  content: "";
  position: absolute;
  inset: 0 9px -10px;
  background: #bed5ff;
  border-radius: 20px;
  z-index: -1;
  transform: rotate(2deg);
}
.deck.swipe:after,
.deck.bool:after {
  inset: 0 16px -18px;
  z-index: -2;
  background: #ffe58f;
  transform: rotate(-2deg);
}
article {
  background: white;
  border-radius: 18px;
  border: 2px solid #163670;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(16px, 5vw, 36px);
  gap: 16px;
  transition:
    transform 0.32s cubic-bezier(0.18, 0.9, 0.37, 1.32),
    opacity 0.18s;
  overflow-wrap: anywhere;
}
.binary {
  box-shadow: 0 5px #163670;
  transform-origin: 50% 100%;
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
}
.drag {
  transition: none;
  cursor: grabbing;
}
h2 {
  text-align: center;
  font-size: clamp(19px, 4vw, 25px);
  font-weight: 800;
  white-space: pre-wrap;
  line-height: 1.45;
}
.hint {
  text-align: left;
  font-weight: 800;
  color: #184bb5;
  font-size: 13px;
}
.deck {
  animation: deal 0.24s ease-out;
}
@keyframes deal {
  from {
    transform: translateY(10px) scale(0.97);
    opacity: 0.45;
  }
}
.stamp {
  position: absolute;
  top: 8px;
  left: 6px;
  background: #ffdc53;
  padding: 8px;
  transform: rotate(-7deg);
  border: 2px solid;
  border-radius: 5px;
}
.stamp.right {
  left: auto;
  right: 6px;
  transform: rotate(7deg);
}
.deck h2 {
  font-size: clamp(20px, 3vw, 27px);
  text-wrap: pretty;
}
.choice h2,
.match h2,
.sort h2 {
  text-align: left;
  font-size: 21px;
}
.choice .options button {
  justify-content: start;
  text-align: left;
  gap: 15px;
}
.choice b {
  border-right: 1px solid;
  padding-right: 12px;
}
.deck.bool .two button {
  flex-direction: column;
  min-height: 76px;
  background: #ffecaa;
  color: #193259;
  border-color: #193259;
}
.deck.bool .two button:last-child {
  background: #dceaff;
}
.deck .two button.lit {
  transform: scale(1.05);
  outline: 3px solid #b54708;
}
.pairs {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.pairs legend {
  margin-bottom: 8px;
  text-align: left;
}
.deck .pairs button {
  width: 100%;
  min-width: 0;
  flex-wrap: wrap;
  justify-content: space-between;
  overflow-wrap: anywhere;
  align-items: center;
  text-align: left;
}
.pairs button span {
  font-weight: 500;
}
.deck .pairs button[aria-expanded="true"],
.deck .pairs button[aria-pressed="true"] {
  background: #ffdf71;
  color: #143577;
  border-color: #143577;
}
.deck .check-pairs:enabled {
  background: #1646af;
  color: white;
}
.sort .row {
  cursor: grab;
  text-align: left;
  background: #edf4ff;
  border-left: 4px solid #2154be;
  padding-left: 12px;
}
.deck.fill input {
  border: 0;
  border-radius: 0;
  border-bottom: 3px solid #245be0;
  text-align: center;
  font-size: 20px;
}
.flash article {
  background: #fff5ce;
  border-style: dashed;
}
.pad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}
.deck.calc input {
  font-size: 22px;
  text-align: right;
  background: #edf4ff;
  font-variant-numeric: tabular-nums;
}
.deck form > button {
  background: #1646af;
  color: white;
}
.options,
.flip,
form {
  display: grid;
  gap: 10px;
}
.two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.deck button {
  min-height: 48px;
  border: 2px solid #dbeafe;
  color: #1747ad;
  background: #f6faff;
  white-space: normal;
}
.deck button.lit,
.deck button:hover {
  background: #ffeaa4;
  color: #78350f;
  border-color: #ffb94f;
}
.row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.row span {
  flex: 1;
}
.flip {
  animation: flip 0.28s ease-out;
}
@keyframes flip {
  from {
    transform: rotateY(85deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  article,
  .flip {
    transition: none;
    animation: none;
  }
}
</style>
