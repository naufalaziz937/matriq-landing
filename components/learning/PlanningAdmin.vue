<script setup>
const { $appDialog } = useNuxtApp()
import { usePlanning } from "~/composables/usePlanning";
const { call, error, busy } = usePlanning();
const list = ref(),
  draft = ref({}),
  preview = ref(),
  page = ref(0),
  notice = ref(""),
  search = ref(""),
  editing = ref(false);
const labels = {
  kind: "Jenis",
  code: "Kode prodi, nama platform atau SNBT",
  year: "Tahun",
  level: "Jenjang",
  program: "Nama prodi",
  campus: "Nama kampus",
  campus_code: "Kode resmi kampus",
  short: "Singkatan kampus",
  city: "Kabupaten atau kota",
  province: "Kode provinsi (2 angka)",
  type: "Jenis kampus",
  campus_accreditation: "Akreditasi kampus",
  snbt: "Peserta SNBT tahun ini",
  field: "Bidang ilmu",
  seats: "Kursi",
  applicants: "Peminat",
  accreditation: "Akreditasi",
  cost: "Biaya",
  description: "Deskripsi",
  skills: "Kompetensi",
  career: "Prospek karier",
  website: "Situs resmi",
  logo: "URL logo",
  source: "Sumber HTTPS",
  combinations: "Kombinasi S1,D4,D3",
  minimum: "Minimal rekap untuk rekomendasi",
};
const keys = computed(() =>
  Object.keys(labels).filter(
    (k) =>
      ["kind", "code", "year"].includes(k) ||
      (draft.value.kind === "rules"
        ? ["source", "combinations", "minimum"].includes(k)
        : draft.value.kind === "program" &&
          !["combinations", "minimum"].includes(k)),
  ),
);
function edit(
  row = { kind: "program", code: "", year: 2027 },
  existing = false,
) {
  draft.value = { ...row };
  editing.value = existing;
  preview.value = null;
  notice.value = "";
}
async function load(n = 0) {
  const d = await call("list", { page: n });
  if (d) {
    list.value = d;
    page.value = n;
    edit();
  }
}
async function check(file) {
  notice.value = "";
  preview.value = await call(
    "preview",
    { rows: [Object.fromEntries(keys.value.map((k) => [k, draft.value[k]]))] },
    file,
  );
}
async function apply(row) {
  if (
    row &&
    !await $appDialog.confirm({title:'Hapus data tahunan?', message:row.code + ' · ' + row.year, confirmText:'Hapus'})
  )
    return;
  if (
    await call(row ? "remove" : "save", {
      rows: row ? [row] : preview.value.rows,
    })
  ) {
    await load(page.value);
    notice.value = row ? "Data dihapus." : "Data tersimpan.";
  }
}
</script>
<template>
  <details
    class="learning-card mb-5 text-sm planning-admin"
    @toggle="!list && $event.target.open && load()"
  >
    <summary class="cursor-pointer text-base font-black">
      Data tahunan prodi, platform tryout dan aturan SNBT
    </summary>
    <p v-if="error" role="alert">{{ error }}</p>
    <template v-if="list">
      <nav>
        <button :disabled="busy" @click="call('template')">
          Unduh template</button
        ><button :disabled="busy" @click="call('export', { page })">
          Ekspor halaman
        </button>
        <label
          >Impor Excel
          <AppFileField :busy="busy" @clear="preview = null"
            accept=".xlsx"
            :disabled="busy"
            @change="
              $event.target.files[0] && check($event.target.files[0]);
              $event.target.value = '';
            "
        /></label>
      </nav>
      <p>
        Gunakan kode prodi dari daftar kampus. Catat kuota dan peminat untuk
        tahun yang sama. Satu berkas memuat maksimal 500 baris.
      </p>
      <form
        @submit.prevent="check()"
        class="my-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        <label v-for="k in keys" :key="k"
          >{{ labels[k] }}
          <select v-app-select
            v-if="k === 'kind'"
            v-model="draft.kind"
            :disabled="editing"
            @change="
              edit({
                kind: draft.kind,
                year: 2027,
                code: draft.kind === 'rules' ? 'SNBT' : '',
              })
            "
          >
            <option value="program">Program studi</option>
            <option value="rules">Aturan SNBT</option>
            <option value="platform">Platform tryout</option>
          </select>
          <select v-app-select v-else-if="k === 'level'" v-model="draft.level">
            <option value="">Belum tersedia</option>
            <option>S1</option>
            <option>D4</option>
            <option>D3</option>
            <option v-for="l in ['D1','D2','S2','S3','Profesi']" :key="l">{{ l }}</option>
          </select>
          <select v-app-select v-else-if="k === 'snbt'" v-model="draft.snbt">
            <option value="">Belum terverifikasi</option>
            <option value="1">Ya</option>
            <option value="0">Tidak</option>
          </select>
          <textarea
            v-else-if="
              ['combinations', 'description', 'career', 'skills'].includes(k)
            "
            v-model.trim="draft[k]"
            rows="3"
          />
          <input
            v-else
            v-model.trim="draft[k]"
            :disabled="editing && ['year', 'code'].includes(k)"
            :type="
              ['source', 'website', 'logo'].includes(k)
                ? 'url'
                : ['year', 'seats', 'applicants', 'minimum'].includes(k)
                  ? 'number'
                  : 'text'
            "
          />
        </label>
        <p v-if="draft.kind === 'rules'">
          Pisahkan kombinasi dengan |. Contoh 2,1,1 berarti dua S1, satu D4, dan
          satu D3. Masukkan semua kombinasi yang diizinkan.
        </p>
        <nav>
          <button class="learning-action" :disabled="busy">Periksa data</button
          ><button type="button" @click="edit()">Entri baru</button>
        </nav>
      </form>
      <section v-if="preview" class="space-y-2 bg-amber-50 p-3">
        <strong>Pratinjau {{ preview.rows.length }} baris</strong>
        <p v-for="e in preview.errors" :key="e">{{ e }}</p>
        <div class="max-h-72 overflow-auto">
          <table>
            <thead>
              <tr>
                <th v-for="k in list.headers" :key="k">{{ labels[k] }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(x, i) in preview.rows" :key="i">
                <td v-for="k in list.headers" :key="k">{{ x[k] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>Data dengan jenis, kode dan tahun yang sama akan diperbarui.</p>
        <button
          class="learning-action"
          :disabled="busy || preview.errors.length > 0"
          @click="apply()"
        >
          Konfirmasi dan simpan
        </button>
      </section>
      <p role="status">{{ notice }}</p>
      <label
        >Cari di halaman ini<input v-model.trim="search" type="search"
      /></label>
      <div class="max-h-72 overflow-auto">
        <table class="w-full">
          <tbody>
            <tr
              v-for="x in list.rows.filter((x) =>
                [x.kind, x.code, x.year]
                  .join(' ')
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )"
              :key="x.kind + x.code + x.year"
            >
              <th>{{ x.code }}</th>
              <td>{{ x.year }}</td>
              <td>{{ x.kind }}</td>
              <td>
                <button @click="edit(x, true)">Edit</button
                ><button :disabled="busy" @click="apply(x)">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <MatriqPagination v-if="page||list.more" :page="page+1" :size="20" :count="list.rows.length" :more="!!list.more" @change="load($event-1)"/>
      <details>
        <summary>Riwayat perubahan terbaru</summary>
        <p v-for="x in list.changes" :key="x.at">
          {{ new Date(x.at).toLocaleString("id-ID") }} ·
          {{ x.action === "remove" ? "Hapus" : "Simpan" }} {{ x.count }} baris ·
          {{ x.first }}
        </p>
      </details>
    </template>
  </details>
</template>
<style scoped>
input,
select,
textarea {
  display: block;
  min-width: 0;
  width: 100%;
  border: 1px solid #95aac4;
  border-radius: 9px;
  background: white;
  padding: 9px;
  font-weight: 400;
}
label,
button,
summary {
  font-weight: 700;
  min-width: 0;
}
nav {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin: 10px 0;
}
button {
  min-height: 42px;
}
button:not(.learning-action) {
  color: #1647a2;
  padding: 8px;
}
button:disabled {
  opacity: 0.5;
}
td,
th {
  padding: 8px;
  border-bottom: 1px solid #d2def5;
  min-width: 105px;
  text-align: left;
  overflow-wrap: anywhere;
}
</style>
