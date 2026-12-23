<script setup>
import { Headphones, X } from "lucide-vue-next";
import ChannelIcon from "./ChannelIcon.vue";
import { destination } from "~/utils/supportChannels";
const props = defineProps({
  items: Array,
  faq: Array,
  name: String,
  preview: Boolean,
});
const open = ref(props.preview),
  root = ref(),
  trigger = ref(),
  dialog = ref(),
  query = ref(""),
  lift = ref(0),
  hidden = ref(false);
const published = computed(() => props.faq.filter((f) => f.published));
const results = computed(() =>
  published.value.filter((f) =>
    [f.category, f.question, f.answer]
      .join(" ")
      .toLowerCase()
      .includes(query.value.trim().toLowerCase()),
  ),
);
const links = computed(() =>
  props.items.filter(
    (c) =>
      c.enabled &&
      c.label.trim() &&
      destination(c) &&
      (c.kind !== "FAQ" || published.value.length),
  ),
);
const ink = (hex) => {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((s) => parseInt(s, 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.18 ? "#081630" : "white";
};
function close() {
  open.value = false;
  trigger.value?.focus({ preventScroll: true });
}
function outside(e) {
  if (!props.preview && !root.value?.contains(e.target)) open.value = false;
}
function escape(e) {
  if (
    e.key === "Escape" &&
    open.value &&
    (!props.preview || root.value?.contains(e.target))
  )
    close();
}
function choose(e, c) {
  close();
  if (c.kind === "FAQ") {
    e.preventDefault();
    query.value = "";
    dialog.value.showModal();
  }
}
let frame, observer;
const route = useRoute();
watch(
  () => route.fullPath,
  () => {
    open.value = false;
    dialog.value?.close();
    position();
  },
  { flush: "post" },
);
function position() {
  if (props.preview || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (!root.value) return;
    const r = root.value.getBoundingClientRect();
    const y = r.bottom + lift.value;
    let move = 0;
    for (let step = 0; step < 4; step++) {
      const before = move;
      for (const dx of [4, 26, 48])
        for (const dy of [4, 26, 48]) {
          for (const el of document.elementsFromPoint(
            r.right - dx,
            y - before - dy,
          )) {
            const action = el.closest(
              "button, input, textarea, select, a, [role=button], nav, [contenteditable=true]",
            );
            if (action && !root.value.contains(action)) {
              const next = y - action.getBoundingClientRect().top + 10;
              if (next <= Math.min(220, y - 150)) move = Math.max(move, next);
            }
          }
        }
      if (before === move) break;
    }
    hidden.value = !!document.querySelector(
      "[data-sheet-backdrop], [aria-modal=true]:not([hidden]), dialog[open]",
    );
    lift.value = move;
  });
}
onMounted(() => {
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", escape);
  if (props.preview) return;
  for (const key of ["resize", "scroll", "focusin", "focusout"])
    window.addEventListener(key, position, true);
  observer = new MutationObserver((records) => {
    if (records.some((record) => !root.value?.contains(record.target)))
      position();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["open", "aria-modal", "hidden"],
  });
  position();
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", outside);
  document.removeEventListener("keydown", escape);
  for (const key of ["resize", "scroll", "focusin", "focusout"])
    window.removeEventListener(key, position, true);
  observer?.disconnect();
  cancelAnimationFrame(frame);
});
watch(links, (v, previous) => {
  if (!v.length) open.value = false;
  else if (props.preview && !previous.length) open.value = true;
});
</script>
<template>
  <div
    v-if="links.length || !preview"
    ref="root"
    class="support-dial"
    :class="{ sample: preview }"
    :style="{
      '--lift': lift + 'px',
      visibility: hidden && !preview ? 'hidden' : 'visible',
    }"
    @focusout="
      (e) => {
        if (e.relatedTarget) outside({ target: e.relatedTarget });
      }
    "
  >
    <button
      ref="trigger"
      type="button"
      class="main"
      :aria-label="open ? 'Tutup bantuan' : name || 'Bantuan'"
      :aria-expanded="open"
      @click="open = !open"
    >
      <X v-if="open" /><Headphones v-else />
    </button>
    <div v-if="open" class="channels">
      <span v-if="!links.length" role="status" class="empty"
        >Belum ada kanal bantuan yang tersedia di halaman ini.</span
      >
      <a
        v-for="(c, i) in links"
        :key="i"
        :href="destination(c)"
        :target="['FAQ', 'Email'].includes(c.kind) ? undefined : '_blank'"
        rel="noopener noreferrer"
        :style="{ '--delay': Math.min(i, 6) * 45 + 'ms' }"
        @click="choose($event, c)"
      >
        <span>{{ c.label }}</span><i
          :style="{ background: c.color, color: ink(c.color) }"
          ><ChannelIcon :icon="c.icon"
        /></i>
      </a>
    </div>
  </div>
  <p v-else-if="preview" class="text-sm">
    Aktifkan kanal dan isi tujuannya. FAQ muncul setelah ada jawaban yang
    terbit.
  </p>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="answers"
      aria-label="Pertanyaan umum"
      @click.self="dialog.close()"
      @close="trigger?.focus()"
    >
      <section>
        <header>
          <h2>Pertanyaan umum</h2>
          <button type="button" aria-label="Tutup FAQ" @click="dialog.close()">
            <X />
          </button>
        </header>
        <input
          type="search"
          v-model="query"
          placeholder="Cari pertanyaan atau kategori"
          aria-label="Cari FAQ"
        />
        <details v-for="f in results" :key="f.category + f.question">
          <summary>
            <small>{{ f.category }}</small>{{ f.question }}
          </summary>
          <p>{{ f.answer }}</p>
        </details>
        <p v-if="!results.length">Tidak ada hasil. Coba kata lain.</p>
      </section>
    </dialog>
  </Teleport>
</template>
<style scoped>
.empty {
  max-width: 210px;
  white-space: normal;
}
.support-dial {
  position: fixed;
  z-index: 39;
  right: 18px;
  bottom: calc(92px + env(safe-area-inset-bottom) + var(--lift));
  width: 52px;
  color: #102454;
  --space: 172px;
}
@media (min-width: 1024px) {
  .support-dial {
    bottom: calc(24px + var(--lift));
    --space: 106px;
  }
}
.support-dial.sample {
  position: relative;
  z-index: 1;
  width: auto;
  inset: auto;
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-end;
  padding: 8px;
}
.main,
i {
  display: grid;
  place-items: center;
  border: 2px solid #102454;
  border-radius: 50%;
  box-shadow: 2px 3px #102454;
  transition: transform 0.25s cubic-bezier(0.2, 1.65, 0.45, 1);
}
.main {
  width: 52px;
  height: 52px;
  background: #174cde;
  color: white;
  box-shadow:
    2px 3px #102454,
    inset 0 0 0 3px #ffce37;
}
.main[aria-expanded="true"] {
  background: #ff9b32;
  color: #102454;
  transform: rotate(90deg);
}
.channels {
  position: absolute;
  bottom: 100%;
  right: -6px;
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: 12px;
  padding: 8px 9px 13px;
  max-height: calc(100dvh - var(--space) - var(--lift));
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  width: max-content;
  max-width: calc(100vw - 20px);
}
.sample .channels {
  position: static;
  max-width: 100%;
  max-height: 330px;
}
a {
  display: flex;
  align-items: center;
  gap: 9px;
  animation: pop 0.34s cubic-bezier(0.2, 1.55, 0.4, 1) var(--delay) backwards;
  max-width: 100%;
  flex: none;
}
span {
  background: white;
  border: 2px solid #102454;
  border-radius: 10px;
  font-size: 14px;
  line-height: 1.25;
  font-weight: 800;
  padding: 6px 10px;
  overflow-wrap: anywhere;
  box-shadow: 1px 2px #102454;
}
i {
  flex: none;
  width: 46px;
  height: 46px;
}
a:hover i,
.main:hover:not([aria-expanded="true"]) {
  transform: translateY(-2px) rotate(-6deg);
}
a:focus-visible,
.main:focus-visible {
  outline: 3px solid #ec8008;
  outline-offset: 3px;
}
@keyframes pop {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.84);
  }
}
@media (prefers-reduced-motion: reduce) {
  a,
  .main,
  i {
    animation: none;
    transition: none;
  }
}
.answers {
  margin: auto;
  width: min(92vw, 500px);
  max-height: 80dvh;
  border: 2px solid #102454;
  border-radius: 18px;
  color: #102454;
  box-shadow: 4px 5px #102454;
  overscroll-behavior: contain;
}
.answers::backdrop {
  background: #07153770;
}
section {
  padding: 18px;
  overflow-wrap: anywhere;
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 19px;
  font-weight: 800;
}
header button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
}
input {
  width: 100%;
  padding: 10px;
  border: 1px solid #8295ba;
  border-radius: 10px;
  margin: 10px 0;
}
summary {
  cursor: pointer;
  font-weight: 700;
  padding: 12px 0;
  border-top: 1px solid #d9e3fb;
}
small {
  color: #154cad;
  display: block;
}
p {
  white-space: pre-wrap;
  margin-bottom: 12px;
}
</style>
