<script setup>
definePageMeta({ layout: 'personal', key: (route) => route.fullPath })
import { profileConfig } from '~/utils/showcase'
const { api, busy, error, notice, copy, role } = useCommunity('/showcase')
const handle = useRoute().query.u,
  data = ref()
async function load() {
  data.value = await api(handle ? 'view' : 'own', { handle })
  if (data.value?.mine) data.value.order = profileConfig(data.value).order
}
async function request() {
  if(busy.value || data.value.pending!=null) return
  const v = await api('request', { code: data.value.code, compact: true }, '/user/social')
  if (v) {data.value.pending=true;notice.value='Permintaan dikirim.'}
}
onMounted(load)
</script>
<template>
  <div class="mq stack">
    <CommunityState :busy="busy" :ready="!!data" shape="profile" :error="error" :notice="notice" @retry="load" />
    <ProfileDisplay v-if="data" :data="data">
      <div class="line">
        <NuxtLink v-if="data.mine" class="btn primary" to="/showcase">Edit profil</NuxtLink>
        <span v-else-if="data.pending===true" role="status">Permintaan terkirim</span>
        <NuxtLink v-else-if="data.pending===false" to="/friends?tab=incoming">Lihat permintaan</NuxtLink>
        <button v-else-if="role === 2 && !data.friend && data.code" :disabled="busy" @click="request">
          Tambah teman
        </button>
        <NuxtLink v-if="data.friend" :to="'/profile?opponent=' + data.handle + '#matches'">Head-to-head</NuxtLink>
        <button v-if="!data.mine || data.listed" @click="copy('/profile?u=' + data.handle)">
          Salin tautan
        </button>
      </div>
    </ProfileDisplay>
    <p v-if="data?.mine" class="muted">
      Hanya kamu yang melihat seluruh data di sini. Atur tampilan publik dan lihat pratinjau lewat Edit
      profil. <NuxtLink to="/account">Ubah foto, target atau akun</NuxtLink>
    </p>
    <p v-if="data?.mine && !data.listed">
      Tautan profil masih privat. Aktifkan
      {{ role === 2 ? 'pencarian di halaman Teman' : 'tautan di Edit profil' }} untuk berbagi.
    </p>
    <MatchHistory v-if="data?.mine && role === 2" />
  </div>
</template>
