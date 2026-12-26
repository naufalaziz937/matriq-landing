<script setup>
import { Check, Plus, TriangleAlert } from 'lucide-vue-next'
const props=defineProps({status:String,outgoing:Boolean,busy:Boolean,canRequest:{type:Boolean,default:true}})
const emit=defineEmits(['change'])
function block(){
  if(!props.busy && confirm('Blokir pengguna ini? Pertemanan dan permintaan yang aktif akan dihapus.'))emit('change','block')
}
</script>
<template>
  <div class="friend-actions">
    <button v-if="status==='blocked'" :disabled="busy" @click="emit('change','remove')">Buka blokir</button>
    <template v-else>
      <template v-if="status==='pending'">
        <span v-if="outgoing" class="state">Terkirim</span>
        <button v-else class="primary" :disabled="busy" @click="emit('change','accept')">Terima</button>
        <button :disabled="busy" @click="emit('change','remove')">{{outgoing?'Batalkan':'Tolak'}}</button>
      </template>
      <button v-else class="friend-button" :class="{connected:status==='friends'}"
        :aria-pressed="status==='friends'" :disabled="busy||(!status&&!canRequest)"
        :title="status==='friends'?'Putuskan pertemanan':'Tambah teman'"
        @click="emit('change',status==='friends'?'unfriend':'request')">
        <component :is="status==='friends'?Check:Plus" :size="18" :stroke-width="3" aria-hidden="true"/>Teman
      </button>
      <button type="button" class="block-user" title="Blokir pengguna" aria-label="Blokir pengguna"
        :disabled="busy" @click="block"><TriangleAlert :size="21" :stroke-width="2.5"/></button>
    </template>
  </div>
</template>
<style scoped>
.friend-actions{display:flex;align-items:center;flex-wrap:wrap;gap:.55rem}
.friend-actions button{display:inline-flex;align-items:center;gap:.35rem;font-weight:800;border-radius:.65rem;padding:.4rem .65rem}
html body .friend-actions :is(.friend-button,.block-user){
  background:#ffc443!important;color:#151b45!important;box-shadow:2px 3px #151b45!important;border:2px solid #151b45!important;
  min-height:42px;transition:transform .14s
}
html body .friend-actions button.friend-button.connected{background:#78dcc2!important}
.friend-actions svg{stroke:#151b45!important}
.friend-actions button:enabled:hover{transform:translateY(-2px)}
.friend-actions button:enabled:active{transform:translate(2px,2px)}
.state{font-weight:800;font-size:.84rem}
</style>
