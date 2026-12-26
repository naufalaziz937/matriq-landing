<script setup>
import { subjectCodes } from '~/utils/curriculum'
import { useLearning } from "~/composables/useLearning";
const props = defineProps({ config: Object });
const { busy, error, ask } = useLearning();
const report = ref(),
  page = ref(0);
const coverage = computed(() =>
  subjectCodes.map(
    (subject) =>
      report.value?.preview.find((s) => s.subject === subject) || {
        subject,
        available: 0,
      },
  ),
);
async function load(n) {
  const data = await ask("report", { page: n });
  if (data) {
    page.value = n;
    report.value = data;
  }
}
onMounted(() => load(0));
</script>
<template>
  <section
    :class="{ 'learning-card': !config }"
    class="space-y-3 text-sm break-words"
  >
    <h2 class="font-black text-lg">
      {{ config ? "Cakupan tes diagnostik" : "Analisis kesalahan per soal" }}
    </h2>
    <p v-if="error" role="alert">
      {{ error }} <button type="button" @click="load(page)">Coba lagi</button>
    </p>
    <MatriqLoader v-if="busy" label="Memuat analisis"/>
    <template v-if="report && config">
      <p>
        Soal pilihan ganda aktif. Setiap subtes mendapat kuota sama dengan
        variasi materi dan level.
      </p>
      <p v-for="s in coverage" :key="s.subject">
        <strong>{{ s.subject }}</strong> · {{ s.available }} soal
        <span v-if="s.available"
          >· {{ s.categories }} materi · Level {{ s.levels.join(", ") }}</span
        >
      </p>
      <p v-for="k in ['short', 'full']" :key="k" class="font-bold">
        {{ k === "short" ? "Singkat" : "Lengkap" }} · {{ 7 * config[k] }} soal ·
        {{
          coverage.some((s) => s.available < config[k])
            ? "Kuota belum cukup"
            : config.live
              ? "Aktif"
              : "Draf"
        }}
      </p>
    </template>
    <template v-else-if="report">
      <p>
        Soal dengan sedikitnya tiga jawaban, diurutkan dari jumlah kesalahan
        terbanyak. Periksa kembali pembahasan untuk pilihan yang sering mengecoh
        siswa.
      </p>
      <p v-if="!report.rows.length">
        Belum ada soal lain yang memenuhi batas tersebut.
      </p>
      <article v-for="(q, i) in report.rows" :key="i" class="border-t pt-3">
        <strong
          >{{ q.subject }} · {{ q.topic }} · {{ q.accuracy }}% benar</strong
        >
        <p>{{ q.question }}</p>
        <p>
          {{ q.wrong }} salah dari {{ q.attempts }} jawaban
          <span v-for="(n, a) in q.distractors" :key="a">
            · {{ a }} dipilih {{ n }} kali</span
          >
        </p>
      </article>
      <div class="flex gap-4 font-bold text-blue-800">
        <button v-if="page" :disabled="busy" @click="load(page - 1)">
          Sebelumnya</button
        ><button
          v-if="report.rows.length === 25"
          :disabled="busy"
          @click="load(page + 1)"
        >
          Selanjutnya
        </button>
      </div>
    </template>
  </section>
</template>
