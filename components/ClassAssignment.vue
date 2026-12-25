<script setup>
const props = defineProps({ room: Number })
const emit = defineEmits(['saved'])
const { api, error, busy } = useCommunity('/classroom')
const form = reactive({
  kind: 'bank',
  source: 0,
  ids: [],
  count: 10,
  subject: 'PK',
  publish: 'draft',
  minutes: 30,
  tries: 1,
  target: 75,
})
const kinds = {
  bank: 'Paket Bank Soal',
  quiz: 'Paket Quiz Kilat',
  subject: 'Subtes',
  category: 'Kategori',
  manual: 'Pilih soal',
}
async function save() {
  const payload = {
    ...form,
    class: props.room,
    deadline: new Date(form.deadline).toISOString(),
    publish: form.publish === 'later' ? new Date(form.release).toISOString() : form.publish,
  }
  if (await api('assign', payload)) emit('saved')
}
</script>
<template>
  <form class="sheet stack" @submit.prevent="save">
    <label class="field">Judul tugas<input v-model.trim="form.title" required maxlength="140" /></label>
    <label class="field">Instruksi<textarea v-model="form.instructions" /></label>
    <div class="fields">
      <label class="field"
        >Sumber<select v-app-select v-model="form.kind" @change="form.source = 0">
          <option v-for="(v, k) in kinds" :value="k">{{ v }}</option>
        </select></label
      >
      <label v-if="form.kind === 'subject'" class="field"
        >Subtes<select v-app-select v-model="form.subject">
          <option v-for="s in ['PU', 'PPU', 'PBM', 'PK', 'PM', 'LIP', 'LBE']">{{ s }}</option>
        </select></label
      >
      <label v-if="['subject', 'category'].includes(form.kind)" class="field"
        >Maksimum soal<input v-model.number="form.count" type="number" min="1" max="100" required
      /></label>
    </div>
    <p v-if="form.kind === 'bank'" class="muted">
      Satu paket memuat seluruh soal aktif dalam satu kategori, maksimal 100. Untuk kategori yang lebih besar,
      pilih sumber Kategori.
    </p>
    <p v-if="form.kind === 'quiz'" class="muted">Kartu hafalan tanpa penilaian tidak diikutkan.</p>
    <ClassPicker
      v-if="form.kind === 'manual'"
      v-model="form.ids"
      :room="room"
      kind="manual"
      label="Cari soal"
    />
    <ClassPicker
      v-else-if="form.kind !== 'subject'"
      v-model="form.source"
      :key="form.kind"
      :room="room"
      :kind="form.kind"
      :label="kinds[form.kind]"
    />
    <div class="fields">
      <label class="field"
        >Publikasi<select v-app-select v-model="form.publish">
          <option value="draft">Draft</option>
          <option value="now">Sekarang</option>
          <option value="later">Jadwalkan</option>
        </select></label
      >
      <label v-if="form.publish === 'later'" class="field"
        >Terbit (waktu lokal)<input v-model="form.release" type="datetime-local" required
      /></label>
      <label class="field"
        >Tenggat (waktu lokal)<input v-model="form.deadline" type="datetime-local" required
      /></label>
    </div>
    <div class="fields">
      <label class="field"
        >Target (%)<input v-model.number="form.target" type="number" min="0" max="100" required
      /></label>
      <label class="field"
        >Kesempatan<input v-model.number="form.tries" type="number" min="1" max="50" required
      /></label>
      <label class="field"
        >Durasi (menit)<input v-model.number="form.minutes" type="number" min="1" max="720" required
      /></label>
    </div>
    <label><input v-model="form.late" type="checkbox" /> Terima pengumpulan terlambat</label>
    <label><input v-model="form.show_key" type="checkbox" /> Tampilkan kunci setelah pengumpulan</label>
    <label><input v-model="form.show_why" type="checkbox" /> Tampilkan pembahasan setelah pengumpulan</label>
    <CommunityState ready :busy="busy" :error="error" />
    <div>
      <button
        class="primary"
        :disabled="
          busy || (form.kind === 'manual' ? !form.ids.length : form.kind !== 'subject' && !form.source)
        "
      >
        Simpan tugas
      </button>
    </div>
  </form>
</template>
