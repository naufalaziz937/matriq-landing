<script setup>
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
} from "lucide-vue-next";
import { platforms, destination } from "~/utils/supportChannels";
import FaqAnswer from "../support/FaqAnswer.vue";
const props = defineProps({ filters: Object, draft: Object, disabled: Boolean });
const emit = defineEmits(["change"]);
const dragging = ref(null);
const search = toRef(props.filters,'search'),
  filter = toRef(props.filters,'category'),
  status = toRef(props.filters,'status'),
  newCategory = ref(""),
  warning = ref("");
function matches(c) {
  return (
    (!filter.value || c.category === filter.value) &&
    (!status.value || c.published === (status.value === "published")) &&
    [c.question, c.answer]
      .join(" ")
      .toLowerCase()
      .includes(search.value.trim().toLowerCase())
  );
}
function category(i, name) {
  const cats = props.draft.categories,
    old = cats[i];
  warning.value = "";
  if (
    !name ||
    cats.some((c, n) => n !== i && c.toLowerCase() === name.toLowerCase())
  ) {
    warning.value = "Gunakan nama kategori yang belum dipakai.";
    return;
  }
  if (i < 0) {
    cats.push(name);
    newCategory.value = "";
  } else {
    cats[i] = name;
    for (const f of props.draft.faq) if (f.category === old) f.category = name;
    if (filter.value === old) filter.value = name;
  }
  emit("change");
}
const labels = {
  WhatsApp: "Nomor WhatsApp",
  Email: "Alamat email",
  Instagram: "Username atau URL profil",
};
const defaults = (kind) => ({
  kind,
  label: kind,
  icon: kind,
  color: platforms[kind],
  target: "",
  message: "",
});
function add(key) {
  const item =
    key === "channels"
      ? { ...defaults("Website"), roles: [2, 3], pages: [], enabled: true }
      : {
          question: "",
          answer: "",
          category: filter.value || props.draft.categories[0],
          published: false,
          roles: [2, 3],
        };
  if (key === "faq") {
    search.value = "";
    status.value = "";
  }
  props.draft[key].push(item);
  emit("change");
}
function move(key, from, to) {
  const a = props.draft[key];
  if (from < 0 || to < 0 || to >= a.length || from === to) return;
  a.splice(to, 0, a.splice(from, 1)[0]);
  emit("change");
}
function drop(key, i) {
  if (dragging.value?.key === key) move(key, dragging.value.i, i);
  dragging.value = null;
}
const ids = new WeakMap();
let counter = 0;
function id(c) {
  if (!ids.has(c)) ids.set(c, ++counter);
  return ids.get(c);
}
function applyFaq(action,rows){
  const ids=new Set(rows.map(row=>row.id))
  if(action==='delete')props.draft.faq=props.draft.faq.filter(c=>!ids.has(id(c)))
  else for(const c of props.draft.faq)if(ids.has(id(c)))c.published=action==='active'
  emit('change')
  return true
}
</script>
<template>
  <fieldset
    class="editor sm:col-span-2"
    :disabled="disabled"
    @input="emit('change')"
  >
    <section
      v-for="(title, key) in { channels: 'Kanal bantuan', faq: 'FAQ' }"
      :key="key"
    >
      <h3>{{ title }}</h3>
      <template v-if="key === 'faq'">
        <details>
          <summary class="cursor-pointer py-3 font-bold">
            Kelola kategori ({{ draft.categories.length }})
          </summary>
          <div v-for="(name, n) in draft.categories" :key="name" class="pair">
            <input
              :aria-label="'Nama kategori ' + (n + 1)"
              maxlength="60"
              :value="name"
              @change="
                category(n, $event.target.value.trim());
                $event.target.value = draft.categories[n];
              "
              @keydown.enter.prevent="$event.target.blur()"
            />
            <button
              type="button"
              class="remove"
              :aria-label="'Hapus kategori ' + name"
              :disabled="draft.faq.some((f) => f.category === name)"
              @click="
                draft.categories.splice(n, 1);
                filter = '';
                emit('change');
              "
            >
              Hapus
            </button>
          </div>
          <p>
            Pindahkan pertanyaan ke kategori lain sebelum menghapus kategorinya.
          </p>
          <div class="pair">
            <input
              aria-label="Kategori baru"
              placeholder="Nama kategori baru"
              maxlength="60"
              v-model.trim="newCategory"
              @keydown.enter.prevent="category(-1, newCategory)"
            /><button
              type="button"
              class="add"
              :disabled="!newCategory || draft.categories.length >= 100"
              @click="category(-1, newCategory)"
            >
              Tambah kategori
            </button>
          </div>
          <p role="alert" v-if="warning">{{ warning }}</p>
        </details>
        <input
          type="search"
          aria-label="Cari konten FAQ"
          placeholder="Cari pertanyaan atau jawaban"
          v-model="search"
        />
        <div class="pair">
          <select v-app-select aria-label="Filter kategori" v-model="filter">
            <option value="">Semua kategori</option>
            <option v-for="name in draft.categories" :key="name">
              {{ name }}
            </option>
          </select>
          <select v-app-select aria-label="Filter status" v-model="status">
            <option value="">Semua status</option>
            <option value="draft">Draf</option>
            <option value="published">Terbit</option>
          </select>
        </div>
        <BulkLocal resource="FAQ" :rows="draft.faq.filter(matches).map(c=>({...c,id:id(c)}))" :actions="['active','draft','export','delete']" :disabled="disabled" :apply="applyFaq">Simpan pengaturan bantuan untuk menerapkan perubahan.</BulkLocal>
        <p v-if="!draft.faq.some(matches)">Belum ada pertanyaan yang cocok.</p>
      </template>
      <p>
        {{
          key === "channels"
            ? "Urutan pertama paling dekat dengan tombol bantuan."
            : "Hanya jawaban yang diterbitkan yang bisa dibaca pengguna."
        }}
      </p>
      <article
        v-for="(c, i) in draft[key]"
        v-show="key === 'channels' || matches(c)"
        :key="id(c)"
        @dragover.prevent
        @drop.prevent="drop(key, i)"
      >
        <header>
          <span
            draggable="true"
            data-tip="Seret untuk memindahkan"
            @dragstart="
              dragging = { key, i };
              $event.dataTransfer.setData('text/plain', String(i));
            "
            @dragend="dragging = null"
            ><GripVertical :size="18"
          /></span>
          <strong>{{ i + 1 }}. {{ c.label || c.question || title }}</strong>
          <button
            type="button"
            :aria-label="'Naikkan ' + title + ' ' + (i + 1)"
            :disabled="i === 0"
            @click="move(key, i, i - 1)"
          >
            <ArrowUp :size="17" />
          </button>
          <button
            type="button"
            :aria-label="'Turunkan ' + title + ' ' + (i + 1)"
            :disabled="i === draft[key].length - 1"
            @click="move(key, i, i + 1)"
          >
            <ArrowDown :size="17" />
          </button>
          <button
            type="button"
            :aria-label="'Hapus ' + title + ' ' + (i + 1)"
            class="remove"
            @click="
              draft[key].splice(i, 1);
              emit('change');
            "
          >
            <Trash2 :size="17" />
          </button>
        </header>
        <template v-if="key === 'channels'">
          <label class="check"
            ><input type="checkbox" v-model="c.enabled" />Aktif</label
          >
          <div class="pair">
            <label
              >Tipe<select v-app-select
                :value="c.kind"
                @change="
                  Object.assign(c, defaults($event.target.value));
                  emit('change');
                "
              >
                <option v-for="(_, kind) in platforms" :key="kind">
                  {{ kind }}
                </option>
              </select></label
            >
            <label
              >Label<input v-model.trim="c.label" maxlength="32" required
            /></label>
            <label
              >Ikon<select v-app-select v-model="c.icon">
                <option v-for="(_, kind) in platforms" :key="kind">
                  {{ kind }}
                </option>
              </select></label
            >
            <label>Warna<input type="color" v-model="c.color" /></label>
          </div>
          <label v-if="c.kind !== 'FAQ'"
            >{{ labels[c.kind] || "URL " + c.kind + " (HTTPS)"
            }}<input
              v-model.trim="c.target"
              :required="c.enabled"
              :type="
                c.kind === 'Email' ? 'email' : labels[c.kind] ? 'text' : 'url'
              "
              maxlength="2048"
          /></label>
          <p v-if="(c.enabled || c.target) && !destination(c)" class="remove">
            Isi tujuan {{ c.kind }} yang valid.
          </p>
          <label v-if="['WhatsApp', 'Email'].includes(c.kind)"
            >{{ c.kind === "Email" ? "Subjek" : "Pesan pembuka"
            }}<input v-model="c.message" maxlength="500"
          /></label>
          <div class="roles">
            <label
              v-for="(role, r) in { 0: 'Tamu', 2: 'Siswa', 3: 'Tutor' }"
              :key="role"
              class="check"
              ><input
                type="checkbox"
                :value="Number(r)"
                v-model="c.roles"
                :required="!c.roles.length"
              />{{ role }}</label
            >
          </div>
          <label
            >Halaman<input
              :value="c.pages.join(', ')"
              placeholder="/dashboard, /quiz"
              @change="
                c.pages = $event.target.value
                  .split(',')
                  .map((p) => p.trim())
                  .filter(Boolean)
              "
          /></label>
          <p>
            Kosongkan untuk semua halaman. Pisahkan alamat dengan koma.
            Subhalaman ikut tampil.
          </p>
        </template>
        <template v-else>
          <label class="check"
            ><input type="checkbox" v-model="c.published" />Terbitkan</label
          >
          <div class="roles">
            <label
              v-for="(r, n) in { 2: 'Siswa', 3: 'Tutor' }"
              :key="n"
              class="check"
              ><input type="checkbox" v-model="c.roles" :value="Number(n)" />{{
                r
              }}</label
            >
          </div>
          <label
            >Kategori<select v-app-select v-model="c.category">
              <option v-for="name in draft.categories" :key="name">
                {{ name }}
              </option>
            </select></label
          >
          <label
            >Pertanyaan<input v-model.trim="c.question" maxlength="200"
          /></label>
          <label
            >Jawaban<textarea
              rows="3"
              v-model.trim="c.answer"
              maxlength="2000"
            />
          </label>
          <p>Gunakan **tebal** atau _miring_ untuk menekankan kata.</p>
          <details>
            <summary class="cursor-pointer py-2 font-bold">
              Pratinjau FAQ
            </summary>
            <strong>{{ c.question }}</strong><FaqAnswer :text="c.answer" />
          </details>
        </template>
      </article>
      <button
        type="button"
        class="add"
        :disabled="
          draft[key].length >= (key === 'channels' ? 20 : 80) ||
          (key === 'faq' && !draft.categories.length)
        "
        @click="add(key)"
      >
        <Plus :size="16" />Tambah {{ key === "channels" ? "kanal" : "FAQ" }}
      </button>
    </section>
  </fieldset>
</template>
<style scoped>
.editor {
  min-width: 0;
  font-size: 14px;
  color: #112751;
}
section,
article,
label {
  display: grid;
  gap: 8px;
  min-width: 0;
}
section + section {
  margin-top: 24px;
}
h3 {
  font-size: 17px;
  font-weight: 800;
}
p {
  font-size: 13px;
  color: #475570;
}
article {
  border: 1px solid #b4c9ed;
  border-radius: 14px;
  padding: 12px;
}
header,
.roles,
.check,
button {
  display: flex;
  align-items: center;
  gap: 5px;
}
.roles {
  flex-wrap: wrap;
  gap: 12px;
}
span {
  cursor: grab;
}
strong {
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
button {
  min-height: 40px;
  min-width: 36px;
  justify-content: center;
  border-radius: 9px;
}
button:hover {
  background: #e8f1ff;
}
button:disabled {
  opacity: 0.35;
}
.remove {
  color: #a92323;
}
.add {
  justify-self: start;
  padding: 0 12px;
  border: 2px solid #15315c;
  box-shadow: 2px 2px #15315c;
  background: #ffcf43;
  font-weight: 750;
}
label {
  font-weight: 650;
}
input:not([type="checkbox"]),
select,
textarea {
  min-width: 0;
  width: 100%;
  border: 1px solid #9fb4da;
  border-radius: 9px;
  padding: 8px;
  min-height: 42px;
  background: white;
  font-weight: 400;
}
input[type="checkbox"] {
  width: 18px;
  height: 18px;
}
.pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  gap: 9px;
}
</style>
