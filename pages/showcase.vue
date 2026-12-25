<script setup>
definePageMeta({ layout: 'personal' })
import { profileLabels, profileConfig } from '~/utils/showcase'
const { api, error, notice, busy, role } = useCommunity('/showcase')
const data = ref(),
  handle = ref(''),
  config = ref(),
  viewer = ref('public')
const uploading = ref(false)
const fixed = ['name','photo','cover','bio']
async function load() {
  const d = await api('own')
  if (d) {
    data.value = d
    handle.value = d.handle
    config.value = profileConfig(d)
    config.value.order = [...fixed, ...config.value.order.filter(k=>!fixed.includes(k))]
  }
}
async function save() {
  const d = await api('save', { handle: handle.value, config: config.value })
  if (d) {
    data.value = d
    handle.value = d.handle
    notice.value = 'Profil disimpan.'
  }
}
function move(i, n) {
  const a = config.value.order
  a.splice(i + n, 0, ...a.splice(i, 1))
}
const preview = computed(() => {
  const c = config.value,
    v = { ...data.value.values, name: c.name, bio: c.bio, cover: c.cover }
  for (const k of ['badges', 'achievements']) v[k] = data.value.earned.filter((x) => c[k].includes(x.id))
  for (const k of c.order) if (c.visibility[k] !== 'public' && c.visibility[k] !== viewer.value) delete v[k]
  return { values: v, handle: handle.value.replace(/^@/, '').toLowerCase(), order: c.order }
})
onMounted(load)
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Edit profil</h1>
      <NuxtLink to="/profile">Lihat profil</NuxtLink>
    </div>
    <CommunityState shape="profile" :ready="!!data" :busy="busy" :error="error" :notice="notice" @retry="load" />
    <form v-if="config" class="stack editor" @submit.prevent="save">
      <div class="sheet stack">
        <div class="line">
          <MatriqAvatar :src="data.values.photo" :name="data.values.name || data.handle" :size="72"/>
          <div class="min-w-0 flex-1"><h2>{{data.values.name || '@'+data.handle}}</h2>
            <NuxtLink to="/account">Ganti foto, PTN dan prodi</NuxtLink>
          </div>
        </div>
        <div class="fields">
          <label class="field"
            >Username<input
              v-model="handle"
              required
              minlength="3"
              maxlength="25"
              pattern="@?[a-zA-Z][a-zA-Z0-9._]{2,23}"
              aria-describedby="handle-rule"
          /><small id="handle-rule">Awali dengan huruf. Gunakan 3–24 huruf, angka, titik atau garis bawah. Awalan @ opsional.</small></label>
          <label class="field">Nama tampilan<input v-model.trim="config.name" placeholder="Nama yang ingin ditampilkan" maxlength="60" /><small>Kosongkan jika tidak ingin menampilkan nama.</small></label>
        </div>
        <label class="field">Bio<textarea v-model.trim="config.bio" maxlength="280" /></label>
        <CommunityImage v-model="config.cover" v-model:uploading="uploading" label="Gambar sampul" />
        <p class="muted">
          Nama pengguna terlihat saat profil dapat dicari. Jangan sertakan kontak pribadi.

        </p>
        <label v-if="role !== 2"
          ><input type="checkbox" v-model="config.listed" /> Izinkan pengguna MatrIQ membuka tautan
          profil</label
        >
      </div>
      <section class="sheet">
        <h2>Siapa yang dapat melihatnya?</h2>
        <div v-for="(k, i) in config.order" :key="k" class="line between row permission">
          <strong>{{ profileLabels[k] }}</strong>
          <div class="line">
            <select v-app-select
              v-model="config.visibility[k]"
              class="!w-auto"
              :aria-label="'Privasi ' + profileLabels[k]"
            >
              <option value="public">Publik</option>
              <option value="friends">Teman</option>
              <option value="private">Privat</option>
            </select>
            <button
              v-if="!fixed.includes(k)"
              type="button"
              :disabled="i===fixed.length"
              :aria-label="'Naikkan ' + profileLabels[k]"
              @click="move(i, -1)"
            >
              ↑
            </button>
            <button
              v-if="!fixed.includes(k)"
              type="button"
              :disabled="i === config.order.length - 1"
              :aria-label="'Turunkan ' + profileLabels[k]"
              @click="move(i, 1)"
            >
              ↓
            </button>
          </div>
          <div v-if="['badges', 'achievements'].includes(k)" class="line w-full">
            <small v-if="!data.earned.length">Belum ada pencapaian terbuka.</small>
            <label v-for="a in data.earned" :key="a.id"
              ><input
                v-model="config[k]"
                type="checkbox"
                :value="a.id"
                :disabled="config[k].length >= 6 && !config[k].includes(a.id)"
              />
              {{ a.name }}</label
            >
          </div>
        </div>
      </section>
      <div class="line between">
        <h2>Pratinjau</h2>
        <select v-app-select v-model="viewer" aria-label="Lihat sebagai" class="!w-auto">
          <option value="public">Publik</option>
          <option value="friends">Teman</option>
        </select>
      </div>
      <ProfileDisplay :data="preview" />
      <div class="line save">
        <button class="primary" :disabled="busy || uploading">Simpan profil</button
        ><NuxtLink to="/profile">Kembali</NuxtLink>
      </div>
      <CommunityState :error="error" :notice="notice" />
    </form>
  </div>
</template>
<style scoped>
.editor .fields{align-items:start}
.editor .field{align-content:start}
.editor .field input{height:46px}
.editor textarea{min-height:100px}
.editor .permission{gap:.65rem;padding-block:.8rem}
.permission>.line:not(.w-full){display:grid;grid-template-columns:8rem 44px 44px;gap:.45rem}
.permission :deep(.app-select){min-width:0}
.save{justify-content:flex-end;padding-block:.6rem}
.save button{min-width:160px}
@media(max-width:540px){.permission>.line:not(.w-full){width:100%;grid-template-columns:1fr 44px 44px}.save{justify-content:space-between}}
</style>
