<script setup>
definePageMeta({ layout: 'personal', key: (route) => route.fullPath })
import { profileConfig } from '~/utils/showcase'
const { api, busy, error, notice, copy, role } = useCommunity('/showcase')
const handle = useRoute().query.u,
  data = ref()
const saved=useState('savedShowcase',()=>null)
let timer
onBeforeUnmount(()=>clearTimeout(timer))
async function load() {
  if(!handle && saved.value){
    data.value=saved.value
    saved.value=null
    notice.value='Profil disimpan.'
    timer=setTimeout(()=>notice.value='',4000)
  }else data.value = await api(handle ? 'view' : 'own', { handle })
  if (data.value?.mine) {
    const c=profileConfig(data.value)
    data.value.order=c.order.filter(k=>!c.hidden?.includes(k))
  }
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
    <CommunityState :busy="busy" :ready="!!data" shape="profile" :error="error"  @retry="load" />
    <p v-if="notice" role="status" class="feedback">{{notice}}</p>
    <ProfileDisplay v-if="data" :data="data" :history="data.mine && role===2">
      <template #matches><MatchHistory class="mt-5" v-if="data.mine && role===2"/></template>
      <div class="line">
        <NuxtLink v-if="data.mine" class="btn primary" to="/showcase">Edit profil</NuxtLink>
        <span v-else-if="data.pending===true" role="status">Permintaan terkirim</span>
        <NuxtLink v-else-if="data.pending===false" to="/friends?tab=incoming">Lihat permintaan</NuxtLink>
        <button v-else-if="role === 2 && !data.friend && data.code" :disabled="busy" @click="request">
          Tambah teman
        </button>
        <ManageAccount :id="data.manageId"/>
        <NuxtLink v-if="data.friend" :to="'/profile?opponent=' + data.handle + '#matches'">Head-to-head</NuxtLink>
        <button v-if="!data.mine || data.listed" @click="copy('/profile?u=' + data.handle)">
          Salin tautan
        </button>
      </div>
    </ProfileDisplay>
    <p v-if="data?.mine" class="muted">
      {{data.listed?'Profil dapat dibuka melalui tautan.':'Tautan profil masih privat.'}}
      {{data.config?.publicIdentity?'Nama tampilan, username, foto, dan bio bersifat publik bagi pengunjung profil.':'Izin identitas lama tetap berlaku sampai kamu menyimpan profil.'}}
      <NuxtLink :to="role===2?'/friends':'/showcase'">Atur akses</NuxtLink>
    </p>
  </div>
</template>
<style scoped>
.feedback{position:fixed;top:1rem;left:50%;transform:translateX(-50%);z-index:100;background:#78dcc2;color:#151b45!important;font-weight:800;border:2px solid #151b45;box-shadow:3px 3px #151b45;border-radius:.8rem;padding:.7rem 1.1rem;pointer-events:none}
</style>
