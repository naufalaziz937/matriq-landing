<script setup>
const props = defineProps({ card: Object, locked: Boolean });
const emit = defineEmits(["answer", "flip"]);
const input = ref(""),
  dx = ref(0),
  drag = ref(false),
  exit = ref(0);
const binary = computed(() => ["swipe", "bool"].includes(props.card.type));
const order = ref([...props.card.options]),
  matches = ref(props.card.options.map(() => ""));
let x, y, pointer;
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
  y = e.clientY;
  pointer = e.pointerId;
  e.currentTarget.setPointerCapture(pointer);
  drag.value = true;
}
function move(e) {
  if (!drag.value || e.pointerId !== pointer) return;
  if (Math.abs(e.clientY - y) > Math.abs(e.clientX - x) + 35) return reset();
  dx.value = e.clientX - x;
}
function reset() {
  drag.value = false;
  dx.value = 0;
}
function release(e) {
  if (!drag.value || e.pointerId !== pointer) return;
  move(e);
  const d = dx.value;
  reset();
  if (Math.abs(d) >= Math.min(95, e.currentTarget.clientWidth * 0.24))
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
  if (
    props.locked ||
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target.closest("input,select,textarea")
  )
    return;
  if (binary.value && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    pick(Number(e.key === "ArrowRight"));
  }
  if ((binary.value || props.card.type === "choice") && /^[1-5]$/.test(e.key))
    pick(Number(e.key) - 1);
}
onMounted(() => window.addEventListener("keydown", key));
onUnmounted(() => window.removeEventListener("keydown", key));
function swap(i, j) {
  order.value.splice(j, 0, ...order.value.splice(i, 1));
}
</script>
<template>
  <section class="deck" :aria-busy="locked">
    <article
      :class="{ binary, drag }"
      :style="{
        transform:
          'translateX(' +
          (exit ? exit * 115 + '%' : dx + 'px') +
          ') rotate(' +
          dx / 24 +
          'deg)',
        opacity: exit ? 0 : 1,
      }"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="release"
      @pointercancel="reset"
      @lostpointercapture="reset"
    >
      <img
        v-if="card.media"
        :src="card.media"
        alt="Ilustrasi soal"
        draggable="false"
        class="max-h-44 mx-auto object-contain"
      />
      <p v-if="binary" class="hint">Geser atau tekan ← / →</p>
      <h2>{{ card.q }}</h2>
      <div
        v-if="binary || card.type === 'choice'"
        class="options"
        :class="{ two: binary }"
      >
        <button
          v-for="(o, i) in card.options"
          :key="o"
          :disabled="locked"
          :class="{ lit: binary && (i ? dx > 45 : dx < -45) }"
          @click="pick(i)"
        >
          <b>{{ binary ? (i ? "→" : "←") : i + 1 }}</b> {{ o }}
        </button>
      </div>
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
        <label v-for="(left, i) in card.options" :key="left"
          >{{ left
          }}<select v-model="matches[i]">
            <option value="">Pilih pasangan</option>
            <option
              v-for="o in card.pairs"
              :key="o"
              :disabled="matches.includes(o) && matches[i] !== o"
            >
              {{ o }}
            </option>
          </select></label
        >
        <button
          :disabled="locked || matches.includes('')"
          @click="emit('answer', matches.join('|'))"
        >
          Periksa pasangan
        </button>
      </template>
      <template v-else-if="card.type === 'sort'">
        <div v-for="(o, i) in order" :key="o" class="row">
          <span>{{ i + 1 }}. {{ o }}</span
          ><button
            :disabled="!i"
            :aria-label="'Naik ' + o"
            @click="swap(i, i - 1)"
          >
            ↑</button
          ><button
            :disabled="i === order.length - 1"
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
        <input
          v-model="input"
          :inputmode="card.type === 'calc' ? 'decimal' : 'text'"
          aria-label="Jawaban"
          placeholder="Ketik jawabanmu"
          required
          maxlength="800"
        /><button :disabled="locked">Periksa jawaban</button>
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
.deck:before,
.deck:after {
  content: "";
  position: absolute;
  inset: 0 9px -10px;
  background: #bed5ff;
  border-radius: 30px;
  z-index: -1;
  transform: rotate(2deg);
}
.deck:after {
  inset: 0 16px -18px;
  z-index: -2;
  background: #ffe58f;
  transform: rotate(-2deg);
}
article {
  background: white;
  border-radius: 28px;
  box-shadow: 0 10px 34px #193b7218;
  border: 1px solid #dbeafe;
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
  text-align: center;
  color: #475569;
  font-size: 13px;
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
