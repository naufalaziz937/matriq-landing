<script setup>
import { TriangleAlert } from 'lucide-vue-next'
import { canAccessPage } from '~/utils/roles'
import { useAuthStore } from '~/stores/api/auth'
defineProps({ id:Number })
const auth=useAuthStore()
</script>
<template>
  <NuxtLink v-if="id && Number(auth.user?.role)===1 && canAccessPage(1,'users.update')"
    :to="'/users?manage='+id" title="Kelola akun" aria-label="Kelola akun" class="hazard">
    <TriangleAlert :size="22" :stroke-width="2.5" aria-hidden="true"/>
  </NuxtLink>
</template>
<style scoped>
body .mq .hazard{display:inline-grid;place-items:center;flex:none;background:#ffc443!important;color:#151b45!important;border:2px solid #151b45;width:44px;height:44px;border-radius:12px;box-shadow:3px 3px #151b45}
.hazard svg{stroke:#151b45!important}
.hazard:hover{transform:translateY(-2px)}
.hazard:active{transform:translate(2px,2px);box-shadow:none}
</style>
