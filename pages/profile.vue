<script setup>
definePageMeta({ layout: 'personal', key: (route) => route.fullPath })
import { profileConfig } from '~/utils/showcase'
const { api, busy, error, notice, copy, role } = useCommunity('/showcase')
const handle = useRoute().query.u,
  data = ref()
const saved=useState('savedShowcase',()=>null)
const undo=ref(false)
async function load() {
  if(!handle && saved.value){
    data.value=saved.value
    saved.value=null
    notice.value='Profil disimpan.'
  }else data.value = await api(handle ? 'view' : 'own', { handle })
  if (data.value?.mine) {
    const c=profileConfig(data.value)
    data.value.order=c.order.filter(k=>!c.hidden?.includes(k))
  }
}
async function change(op){
  if(busy.value)return
  undo.value=false
  const removed=op==='unfriend'
  if(!await api(op,{code:data.value.code,compact:true},'/user/social'))return
  if(op==='block')return navigateTo('/friends?tab=blocked',{replace:true})
  await load()
  undo.value=removed
  notice.value=op==='undo'?'Pertemanan dipulihkan.':removed?'Pertemanan dihapus.':op==='request'?'Permintaan dikirim.':op==='accept'?'Permintaan diterima.':'Permintaan dibatalkan.'
}
onMounted(load)
</script>
<template>
  <div class="mq stack">
    <CommunityState :busy="busy" :ready="!!data" shape="profile" :error="error"  @retry="load" />
    <FriendToast :message="notice" :undo="undo" :busy="busy" @close="notice='';undo=false" @undo="change('undo')"/>
    <ProfileDisplay v-if="data" :data="data" :history="data.mine && role===2">
      <template #matches><MatchHistory class="mt-5" v-if="data.mine && role===2"/></template>
      <div class="line">
        <NuxtLink v-if="data.mine" class="btn primary" to="/showcase">Edit profil</NuxtLink>
        <FriendActions v-else-if="role===2 && data.code" :busy="busy"
          :status="data.friend?'friends':data.pending!=null?'pending':''" :outgoing="data.pending" @change="change"/>
        <NuxtLink v-if="data.friend" :to="'/profile?opponent=' + data.handle + '#matches'">Head-to-head</NuxtLink>
        <button v-if="!data.mine || data.listed" @click="copy('/profile?u=' + data.handle)">
          Salin tautan
        </button>
      </div>
    </ProfileDisplay>
    <p v-if="data?.mine" class="muted">
      {{data.listed?'Profil dapat dibuka melalui tautan.':'Tautan profil masih privat.'}}
      Nama tampilan, username, foto, dan bio kini publik bagi pengunjung, termasuk pada akun lama.
      <NuxtLink :to="role===2?'/friends':'/showcase'">Atur akses</NuxtLink>
    </p>
  </div>
</template>
