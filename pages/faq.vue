<script setup>
import { ArrowLeft, Search, ChevronDown } from "lucide-vue-next";
import { useSupportSettingsStore } from "~/stores/api/supportSettings";
import { useAuthStore } from "~/stores/api/auth";
import { destination } from "~/utils/supportChannels";
import FaqAnswer from "~/components/support/FaqAnswer.vue";
const store = useSupportSettingsStore();
const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const query = ref(""),
  category = ref("");
const loading = ref(true);
useBoundFilters({search:[listText,query],category:[listText,category]})
onMounted(async () => {
  try {
    await store.fetchOnce();
  } finally {
    loading.value = false;
    // A direct URL may resolve before the remote FAQ list is available.
    if (route.hash) {
      await nextTick()
      scrollToContent(document.getElementById(route.hash.slice(1)))
    }
  }
});
const g = computed(() => store.general);
const ready = computed(
  () => [2, 3].includes(Number(auth.user?.role)) && g.value.faq_enabled,
);
const questions = computed(() =>
  (g.value.support_faq || []).filter(
    (f) =>
      f.published && (!f.roles || f.roles.includes(Number(auth.user?.role))),
  ),
);
const slug = (f) =>
  "q-" + encodeURIComponent(f.category + "-" + f.question).replaceAll("%", "_");
const open = ref("");
watch(
  [questions, () => route.hash],
  () => {
    open.value = route.hash.slice(1);
  },
  { immediate: true },
);
const results = computed(() =>
  questions.value.filter(
    (f) =>
      (!category.value || category.value === f.category) &&
      [f.question, f.answer, f.category]
        .join(" ")
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
);
const contacts = computed(() =>
  (g.value.support_channels || []).filter(
    (c) =>
      c.enabled &&
      c.kind !== "FAQ" &&
      destination(c) &&
      (!c.pages.length || c.pages.includes("/faq")),
  ),
);
function toggle(f) {
  open.value = open.value === slug(f) ? "" : slug(f);
  router.replace({ path: "/faq", query: route.query, hash: open.value ? "#" + open.value : "" });
}
function back() {
  if (window.history.state.back) router.back();
  else navigateTo("/dashboard");
}
useHead({ title: "FAQ · Matriq" });
</script>
<template>
  <div class="faq-page">
    <button type="button" class="back" @click="back">
      <ArrowLeft :size="18" />Kembali
    </button>
    <header>
      <div>
        <h1>Pertanyaan umum</h1>
        <p>Cari jawaban tentang akun, latihan, dan fitur Matriq.</p>
      </div>
      <img src="/mascot/belajar.svg" width="100" height="100" alt="" />
    </header>
    <div
      v-if="!store.loaded && (loading || store.isLoading)"
      aria-label="Memuat FAQ"
      role="status"
    >
      <div v-for="i in 4" :key="i" class="skeleton" />
    </div>
    <p v-else-if="!store.loaded" role="alert">
      FAQ belum bisa dimuat.
      <button @click="store.fetchOnce(true)">Coba lagi</button>
    </p>
    <p v-else-if="!ready">FAQ belum tersedia untuk akun ini.</p>
    <template v-else>
      <div class="tools">
        <label
          ><Search :size="19" /><input
            type="search"
            v-model="query"
            placeholder="Cari pertanyaan atau jawaban"
            aria-label="Cari FAQ"
        /></label>
        <select v-app-select v-model="category" aria-label="Kategori FAQ">
          <option value="">Semua kategori</option>
          <option v-for="c in g.faq_categories" :key="c">{{ c }}</option>
        </select>
      </div>
      <div v-if="!results.length" class="empty">
        <h2>
          {{
            questions.length
              ? "Tidak ada hasil"
              : "Belum ada pertanyaan yang terbit"
          }}
        </h2>
        <button
          v-if="questions.length"
          @click="
            query = '';
            category = '';
          "
        >
          Hapus filter
        </button>
      </div>
      <article v-for="(f, i) in results" :id="slug(f)" :key="slug(f) + i">
        <button
          :aria-expanded="open === slug(f)"
          :aria-controls="'answer-' + i"
          @click="toggle(f)"
        >
          <span
            ><small>{{ f.category }}</small
            >{{ f.question }}</span
          ><ChevronDown :size="22" />
        </button>
        <div class="fold" :inert="open !== slug(f)">
          <div><FaqAnswer :id="'answer-' + i" :text="f.answer" /></div>
        </div>
      </article>
    </template>
    <footer v-if="contacts.length">
      <h2>Masih butuh bantuan?</h2>
      <a
        v-for="(c, i) in contacts"
        :key="i"
        :href="destination(c)"
        target="_blank"
        rel="noopener noreferrer"
        >{{ c.label }} ↗</a
      >
    </footer>
  </div>
</template>
<style scoped>
.faq-page {
  width: min(100%, 820px);
  margin: auto;
  padding: 14px clamp(12px, 3vw, 30px) 110px;
  color: #102551;
  overflow-wrap: anywhere;
}
.back,
header,
article button,
.tools,
label,
footer {
  display: flex;
  align-items: center;
  gap: 10px;
}
.back {
  min-height: 44px;
  font-weight: 700;
  color: #154cc7;
}
header,
article {
  border: 2px solid #102551;
  box-shadow: 3px 4px #102551;
  border-radius: 16px;
  background: white;
}
header {
  background: #194eda;
  color: white;
  padding: 14px 20px;
  justify-content: space-between;
  margin-bottom: 21px;
}
h1 {
  font-weight: 900;
  font-size: clamp(22px, 4vw, 32px);
  line-height: 1.15;
  margin-bottom: 6px;
  letter-spacing: -0.03em;
}
header p {
  font-size: 14px;
  color: white;
}
img {
  width: clamp(62px, 18vw, 106px);
  height: auto;
}
.tools {
  flex-wrap: wrap;
  margin-bottom: 18px;
}
label,
select {
  border: 1.5px solid #647fb4;
  background: white;
  padding: 0 12px;
  border-radius: 10px;
  min-height: 46px;
  min-width: 0;
  font-size: 15px;
}
label {
  flex: 2 1 250px;
}
input {
  width: 100%;
  min-width: 0;
  background: none;
}
select {
  flex: 1 1 172px;
}
article {
  margin-bottom: 14px;
  box-shadow: 2px 2px #102551;
}
article button {
  width: 100%;
  text-align: left;
  justify-content: space-between;
  padding: 14px 16px;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.35;
}
article svg {
  flex: none;
  transition: transform 0.22s;
}
small {
  display: block;
  color: #174abb;
  font-weight: 700;
  margin-bottom: 3px;
}
.fold {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.24s ease;
}
.fold > div {
  overflow: hidden;
}
.answer {
  padding: 0 16px 16px;
}
[aria-expanded="true"] + .fold {
  grid-template-rows: 1fr;
}
[aria-expanded="true"] svg {
  transform: rotate(180deg);
  background: #ffae37;
  border-radius: 50%;
}
footer,
.empty {
  margin-top: 24px;
  font-size: 15px;
  flex-wrap: wrap;
  font-weight: 800;
}
footer a,
.empty button {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 6px 12px;
  background: #ffcf39;
  border: 2px solid #102551;
  border-radius: 10px;
  box-shadow: 2px 2px #102551;
}
.skeleton {
  height: 70px;
  background: #dfebff;
  border-radius: 12px;
  margin: 14px 0;
}
@media (max-width: 960px) {
  article button {
    flex-direction: row-reverse;
    justify-content: flex-end;
    padding-inline: 10px 68px;
  }
  .answer,
  footer {
    padding-right: 68px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .fold,
  article svg {
    transition: none;
  }
}
</style>
