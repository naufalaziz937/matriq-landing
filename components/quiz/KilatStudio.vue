<script setup>
import { useQuestionBankStore } from "~/stores/api/questionBank";
const KilatCard = defineAsyncComponent(() => import("./KilatCard.vue"));
const props = defineProps({
  data: Object,
  api: Function,
  admin: Boolean,
  nodes: Array,
  labels: Object,
});
const emit = defineEmits(["back", "refresh"]);
const kinds = {
  swipe: "Geser",
  bool: "Benar / salah",
  choice: "Pilihan ganda",
  match: "Jodohkan",
  sort: "Urutkan",
  fill: "Isian",
  flash: "Flashcard",
  calc: "Hitung cepat",
};
const card = () => ({
  type: "swipe",
  q: "",
  options: ["", ""],
  key: "",
  why: "",
  media: "",
});
const edit = ref(structuredClone(toRaw(props.data))),
  spec = computed(() => edit.value.spec);
const topics = computed(() => props.nodes.filter((n) => n.parent));
const name = (id) => props.nodes.find((x) => x.id === id)?.name;
const index = ref(0),
  current = computed(() => spec.value.cards[index.value]),
  drag = ref(null);
const busy = ref(false),
  err = ref(""),
  preview = ref(false),
  flipped = ref(false),
  sample = ref(""),
  reason = ref(""),
  confirmation = ref(""),
  notice = ref("");
const locked = computed(
  () =>
    !props.admin &&
    ["pending", "published", "archived"].includes(edit.value.status),
);
const nodeId = ref(0),
  parent = ref(0),
  title = ref("");
const bank = useQuestionBankStore();
const importFileName = ref("");
function saveIssue() {
  const message = [
    "Quiz Kilat • Pemeriksaan impor",
    importFileName.value,
    name(edit.value.topic),
    err.value,
    "Perbaiki file lalu unggah ulang. Tidak ada kartu dari file ini yang ditambahkan.",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([message], { type: "text/plain;charset=utf-8" }),
  );
  link.download = "laporan-impor-kuis.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
async function task(fn, fileName = "") {
  if (busy.value) return;
  importFileName.value = fileName;
  busy.value = true;
  err.value = "";
  notice.value = "";
  try {
    await fn();
  } catch (e) {
    err.value = e.data?.message || e.message || "Gagal memproses data.";
  } finally {
    busy.value = false;
  }
}
function save(duplicate = false) {
  task(async () => {
    const id = await props.api("save", {
      ...edit.value,
      id: duplicate ? 0 : edit.value.id,
      spec: {
        ...spec.value,
        title: spec.value.title + (duplicate ? " · Salinan" : ""),
      },
    });
    edit.value = await props.api("edit", { id });
    notice.value = "Draf tersimpan.";
  });
}
function status(next) {
  task(async () => {
    await props.api(next === "delete" ? "delete" : "status", {
      id: edit.value.id,
      rev: edit.value.rev,
      status: next,
      reason: reason.value,
    });
    emit("back");
  });
}
function pickNode(n) {
  nodeId.value = n?.id || 0;
  title.value = n?.name || "";
  parent.value = n?.parent || 0;
}
function saveNode(remove) {
  task(async () => {
    await props.api("node", {
      id: nodeId.value,
      parent: parent.value,
      name: title.value,
      delete: remove,
    });
    pickNode();
    confirmation.value = "";
    emit("refresh");
    notice.value = "Daftar materi diperbarui.";
  });
}
function change() {
  const c = current.value;
  c.key = "";
  c.options =
    c.type === "bool"
      ? ["Benar", "Salah"]
      : ["fill", "flash", "calc"].includes(c.type)
        ? []
        : c.type === "choice"
          ? ["", "", ""]
          : ["", ""];
}
function move(a, b) {
  if (a === null || locked.value) return;
  let cards = spec.value.cards;
  cards.splice(b, 0, ...cards.splice(a, 1));
  index.value = b;
  drag.value = null;
}
function upload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const c = current.value;
  task(async () => {
    if (file.size > 5 * 1024 * 1024) throw Error("Maksimum 5 MB.");
    c.media = (await bank.uploadQuestionImage(file)).data.url;
  });
}
const examples = [
  [
    "swipe",
    "Pilih bentuk baku.",
    "Apotek|Apotik",
    "Apotek",
    "Bentuk baku ialah apotek.",
  ],
  ["bool", "2² = 4", "Benar|Salah", "Benar", "2 × 2 = 4."],
  ["choice", "Manakah bilangan genap?", "1|2|3", "2", "Dua habis dibagi dua."],
  [
    "match",
    "Pasangkan lawan kata.",
    "Naik|Besar",
    "Turun|Kecil",
    "Turun berlawanan dengan naik.",
  ],
  ["sort", "Urutkan dari kecil.", "2|1", "1|2", "Satu lebih kecil dari dua."],
  ["fill", "Isilah: satu, dua, …", "", "tiga", "Urutan bilangan asli."],
  [
    "flash",
    "Apa itu median?",
    "",
    "Nilai tengah",
    "Urutkan data lebih dahulu.",
  ],
  ["calc", "Hitung 4²", "", "16", "4 × 4 = 16."],
];
const format = ref("all"),
  difficulty = ref(3),
  incoming = ref([]),
  importTopic = ref(null);
const subject = computed(
  () => topics.value.find((t) => t.id === edit.value.topic)?.parent,
);
function selectSubject(event) {
  edit.value.topic = topics.value.find(
    (t) => t.parent === Number(event.target.value),
  )?.id;
}
function download(template) {
  task(async () => {
    const cards = template
      ? examples
          .filter(([type]) => format.value === "all" || type === format.value)
          .map(([type, q, o, key, why]) => ({
            difficulty: difficulty.value,
            type,
            q,
            options: o ? o.split("|") : [],
            key,
            why,
          }))
      : spec.value.cards;
    const file = await props.api("download", {
      cards,
      template,
      topic: edit.value.topic,
    });
    const a = document.createElement("a");
    a.href =
      "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64," +
      file;
    a.download = (template ? "Template" : "Quiz") + ".xlsx";
    a.click();
  });
}
function importCards(e) {
  if (locked.value || busy.value) return;
  const f = (e.dataTransfer?.files ?? e.target.files)[0];
  if (!e.dataTransfer) e.target.value = "";
  if (!f) return;
  incoming.value = [];
  task(async () => {
    if (f.size > 262144) throw Error("Maksimum 256 KB.");
    const bytes = new Uint8Array(await f.arrayBuffer());
    let raw = "";
    for (const x of bytes) raw += String.fromCharCode(x);
    const cards = await props.api("preview", {
      file: btoa(raw),
      topic: edit.value.topic,
    });
    const old = spec.value.cards.filter((c) => c.q);
    if (old.length + cards.length > 60) throw Error("Maksimum 60 kartu.");
    incoming.value = cards;
    importTopic.value = edit.value.topic;
  }, f.name);
}
function acceptCards() {
  const old = spec.value.cards.filter((c) => c.q);
  if (
    importTopic.value !== edit.value.topic ||
    old.length + incoming.value.length > 60
  ) {
    err.value = "Periksa topik dan batas 60 kartu.";
    return;
  }
  if (
    incoming.value.some((c) =>
      old.some(
        (o) =>
          o.q.trim().toLowerCase() === c.q.trim().toLowerCase() ||
          o.source_id === c.source_id,
      ),
    )
  ) {
    err.value =
      "Ada pertanyaan atau question_id yang sudah dipakai. Periksa file sebelum mengimpor.";
    return;
  }
  index.value = old.length;
  spec.value.cards = old.concat(incoming.value);
  notice.value =
    incoming.value.length +
    " kartu ditambahkan. Simpan draf untuk menyimpan perubahan.";
  incoming.value = [];
  err.value = "";
}
function demo() {
  flipped.value = false;
  sample.value = "";
  preview.value = true;
}
const demoCard = computed(() => ({
  ...current.value,
  back: flipped.value ? current.value.key : null,
  pairs: current.value.key.split("|").reverse(),
}));
</script>
<template>
  <div class="studio">
    <div class="actions">
      <button @click="emit('back')">← Katalog</button>
      <h1>Studio kuis</h1>
      <small>{{ edit.status || "Baru" }}</small>
    </div>
    <div v-if="err" class="notice" role="alert">
      {{ err }}
      <button v-if="importFileName" @click="saveIssue">
        Unduh laporan kesalahan
      </button>
    </div>
    <p v-if="notice" role="status">{{ notice }}</p>
    <details v-if="admin" class="panel">
      <summary>Kelola subtes dan topik</summary>
      <select
        aria-label="Pilih materi"
        :value="nodeId"
        @change="
          pickNode(nodes.find((n) => n.id === Number($event.target.value)))
        "
      >
        <option value="0">Tambah materi</option>
        <option v-for="n in nodes" :key="n.id" :value="n.id">
          {{ n.parent ? name(n.parent) + " · " : "" }}{{ n.name }}
        </option>
      </select>
      <select v-model="parent" aria-label="Induk" :disabled="!!nodeId">
        <option :value="0">Subtes baru</option>
        <option
          v-for="n in nodes.filter((x) => !x.parent)"
          :key="n.id"
          :value="n.id"
        >
          Topik di {{ n.name }}
        </option>
      </select>
      <input
        v-model="title"
        placeholder="Nama materi"
        aria-label="Nama materi"
      />
      <button :disabled="busy || !title" @click="saveNode(false)">
        Simpan materi
      </button>
      <button v-if="nodeId" @click="confirmation = 'node'">Hapus materi</button>
    </details>
    <fieldset class="panel" :disabled="locked || busy">
      <div class="filters">
        <label>Judul<input v-model="spec.title" maxlength="100" /></label>
        <label
          >Subtes<select :value="subject" @change="selectSubject">
            <option
              v-for="s in nodes.filter((n) => !n.parent)"
              :key="s.id"
              :value="s.id"
            >
              {{ s.name }}
            </option>
          </select></label
        >
        <label
          >Topik<select v-model="edit.topic">
            <option
              v-for="t in topics.filter((n) => n.parent === subject)"
              :key="t.id"
              :value="t.id"
            >
              {{ name(t.parent) }} · {{ t.name }}
            </option>
          </select></label
        >
        <label
          >Tingkat<select v-model="spec.level">
            <option>Dasar</option>
            <option>Menengah</option>
            <option>Lanjut</option>
          </select></label
        >
        <label
          >Durasi Speed (dtk)<input
            type="number"
            v-model.number="spec.seconds"
            min="10"
            max="3600"
        /></label>
        <label
          >Poin per benar<input
            type="number"
            min="1"
            max="100"
            v-model.number="spec.points"
        /></label>
      </div>
      <div class="actions">
        <label v-for="(l, m) in labels" :key="m"
          ><input type="checkbox" v-model="spec.modes" :value="m" />
          {{ l }}</label
        >
      </div>
      <div class="actions">
        <label
          ><input type="checkbox" v-model="spec.flex" /> Bebas jumlah
          kartu</label
        ><label
          ><input type="checkbox" v-model="spec.shuffle" /> Acak kartu dan
          pilihan</label
        ><label
          ><input type="checkbox" v-model="spec.delayed" /> Pembahasan Speed di
          akhir</label
        >
      </div>
      <h2>{{ spec.cards.length }} kartu · seret untuk menyusun</h2>
      <div class="actions">
        <button
          v-for="(c, j) in spec.cards"
          :key="j"
          :class="{ primary: index === j }"
          draggable="true"
          @dragstart="drag = j"
          @dragover.prevent
          @drop.prevent="move(drag, j)"
          @click="index = j"
        >
          {{ j + 1 }}
        </button>
        <button :disabled="index === 0" @click="move(index, index - 1)">
          ←</button
        ><button
          :disabled="index >= spec.cards.length - 1"
          @click="move(index, index + 1)"
        >
          →
        </button>
        <button
          :disabled="spec.cards.length >= 60"
          @click="
            spec.cards.push(card());
            index = spec.cards.length - 1;
          "
        >
          + Kartu
        </button>
        <button
          :disabled="spec.cards.length === 1"
          @click="
            spec.cards.splice(index, 1);
            index = 0;
          "
        >
          Hapus kartu
        </button>
      </div>
      <div class="workbench">
        <div class="fields">
          <label
            >Interaksi<select v-model="current.type" @change="change">
              <option v-for="(k, v) in kinds" :key="v" :value="v">
                {{ k }}
              </option>
            </select></label
          >
          <label
            >Pertanyaan<textarea v-model="current.q" maxlength="1000" />
          </label>
          <div class="filters">
            <label v-for="(_, i) in current.options" :key="i"
              >{{ current.type === "match" ? "Sisi kiri" : "Pilihan" }}
              {{ i + 1
              }}<input
                v-model="current.options[i]"
                :disabled="current.type === 'bool'"
            /></label>
          </div>
          <div
            v-if="['match', 'sort', 'choice'].includes(current.type)"
            class="actions"
          >
            <button
              :disabled="
                current.options.length >= (current.type === 'choice' ? 5 : 10)
              "
              @click="current.options.push('')"
            >
              + Pilihan</button
            ><button
              :disabled="
                current.options.length <= (current.type === 'choice' ? 3 : 2)
              "
              @click="current.options.pop()"
            >
              − Pilihan
            </button>
          </div>
          <label
            >Kunci jawaban<select
              v-if="['swipe', 'bool', 'choice'].includes(current.type)"
              v-model="current.key"
            >
              <option value="">Pilih kunci</option>
              <option v-for="(o, j) in current.options" :key="j">
                {{ o }}
              </option>
            </select>
            <input
              v-else
              v-model="current.key"
              :placeholder="
                ['match', 'sort'].includes(current.type)
                  ? 'Urutan benar dipisah | sesuai urutan kolom'
                  : 'Jawaban'
              "
          /></label>
          <p v-if="current.type === 'match'">
            Tulis pasangan sisi kanan sesuai urutan sisi kiri. Pisahkan dengan
            |.
          </p>
          <p v-if="current.type === 'sort'">
            Tulis semua pilihan sesuai urutan yang benar. Pisahkan dengan |.
          </p>
          <label>Pembahasan<textarea v-model="current.why" /></label>
          <label
            >Ilustrasi Cloudinary<input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="upload" /></label
          ><button v-if="current.media" @click="current.media = ''">
            Lepas gambar
          </button>
          <h3>Impor Excel</h3>
          <label
            >Jenis template<select v-model="format">
              <option value="all">Campuran</option>
              <option v-for="(label, key) in kinds" :key="key" :value="key">
                {{ label }}
              </option>
            </select></label
          >
          <label
            >Kesulitan awal<select v-model="difficulty">
              <option v-for="d in 5" :key="d" :value="d">{{ d }}</option>
            </select></label
          >
          <button @click="download(true)">Unduh Template</button>
          <label @dragover.prevent @drop.prevent="importCards"
            >Tarik file .xlsx ke sini atau pilih file. Maksimal 256 KB.<input
              type="file"
              accept=".xlsx"
              @change="importCards"
          /></label>
          <progress v-if="busy" aria-label="Memproses data"></progress>
          <section v-if="incoming.length">
            <h3>Periksa {{ incoming.length }} kartu</h3>
            <details v-for="c in incoming" :key="c.source_id">
              <summary>{{ kinds[c.type] }} · {{ c.q }}</summary>
              <p>{{ c.options.join(" · ") }}</p>
              <p>Kunci {{ c.key }}</p>
              <p>{{ c.why }}</p>
            </details>
            <button @click="incoming = []">Batalkan impor</button>
            <button class="primary" @click="acceptCards">
              Tambahkan ke draf
            </button>
          </section>
        </div>
        <aside>
          <h2>Pratinjau soal {{ index + 1 }}</h2>
          <KilatCard
            v-if="current.q"
            :key="JSON.stringify(current)"
            :card="demoCard"
            locked
          />
          <p v-else>Tulis pertanyaan untuk melihat tampilan kartu.</p>
          <p v-if="current.key">Kunci · {{ current.key }}</p>
          <p>{{ current.why }}</p>
        </aside>
      </div>
    </fieldset>
    <div class="actions">
      <button @click="demo">Pratinjau kartu</button
      ><button @click="download(false)">Ekspor Excel</button>
      <button
        v-if="!locked"
        :disabled="busy || incoming.length > 0"
        class="primary"
        @click="save()"
      >
        Simpan draf
      </button>
      <button v-if="edit.id" @click="save(true)">Duplikasi</button>
    </div>
    <section v-if="edit.id" class="panel">
      <p>
        Aksi berlaku untuk versi tersimpan. Simpan perubahan sebelum
        melanjutkan. Menyimpan draf menarik paket dari katalog siswa.
      </p>
      <p v-if="edit.reason">Alasan penolakan · {{ edit.reason }}</p>
      <div class="actions">
        <button v-if="!admin && !locked" @click="status('pending')">
          Kirim moderasi
        </button>
        <template v-if="admin"
          ><button class="primary" @click="status('published')">
            Terbitkan</button
          ><button @click="status('draft')">Tarik publikasi</button
          ><button @click="status('archived')">Arsipkan</button>
          <input
            v-model="reason"
            placeholder="Alasan penolakan"
            aria-label="Alasan penolakan"
          /><button :disabled="!reason.trim()" @click="status('rejected')">
            Tolak
          </button></template
        >
        <button v-if="!locked" @click="confirmation = 'delete'">
          Hapus paket
        </button>
      </div>
    </section>
    <dialog
      v-if="confirmation || preview"
      :ref="
        (el) => {
          if (el && !el.open) el.showModal();
        }
      "
      @cancel.prevent="
        confirmation = '';
        preview = false;
      "
      class="veil"
      @keydown.esc="
        confirmation = '';
        preview = false;
      "
    >
      <section class="panel" role="dialog" aria-label="Studio">
        <template v-if="preview"
          ><KilatCard
            :card="demoCard"
            @flip="flipped = true"
            @answer="(v) => (sample = v)"
          />
          <p v-if="sample">
            {{ sample }} · Kunci {{ current.key }} · {{ current.why }}
          </p></template
        >
        <button
          v-else
          @click="
            confirmation === 'node' ? saveNode(true) : status('delete');
            confirmation = '';
          "
        >
          Ya, hapus {{ confirmation === "node" ? "materi" : "paket" }}
        </button>
        <button
          @click="
            confirmation = '';
            preview = false;
          "
        >
          Tutup
        </button>
      </section>
    </dialog>
  </div>
</template>
<style scoped>
.studio fieldset,
.fields,
.workbench > * {
  min-width: 0;
}
.fields,
.workbench {
  display: grid;
  gap: 14px;
}
.studio .workbench {
  border-top: 2px solid #204caf;
  padding-top: 16px;
}
.studio aside {
  padding: 16px;
  background: #edf4ff;
  align-self: start;
}
.studio textarea {
  min-height: 100px;
}
.studio .actions:has([draggable]) {
  max-height: 164px;
  overflow: auto;
  padding: 4px;
}
.studio [draggable] {
  min-width: 44px;
  cursor: grab;
}
.studio label:has([type="checkbox"]) {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
}
.studio .panel {
  min-inline-size: 0;
}
@media (min-width: 1050px) {
  .workbench {
    grid-template-columns: 1fr 1fr;
  }
  .studio aside {
    position: sticky;
    top: 80px;
  }
}
</style>
