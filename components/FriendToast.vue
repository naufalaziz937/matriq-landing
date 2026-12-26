<script setup>
const props=defineProps({message:String,undo:Boolean,busy:Boolean})
const emit=defineEmits(['undo','close'])
watch(()=>props.message,(text,_,cleanup)=>{
  if(!text)return
  const timer=setTimeout(()=>emit('close'),props.undo?9000:4000)
  cleanup(()=>clearTimeout(timer))
},{immediate:true})
</script>
<template>
  <div v-if="message" role="status" class="friend-toast">{{message}}
    <button v-if="undo" :disabled="busy" @click="emit('undo')">Urungkan</button>
  </div>
</template>
<style scoped>
.friend-toast{display:flex;gap:.7rem;align-items:center;position:fixed;left:50%;transform:translateX(-50%);top:1rem;background:#78dcc2;color:#151b45!important;border:2px solid #151b45;box-shadow:3px 3px #151b45;border-radius:.75rem;padding:.7rem 1rem;font-weight:800;z-index:90;width:max-content;max-width:90vw}
.friend-toast button{border:2px solid #151b45;border-radius:10px;background:#fff7de;color:#151b45;padding:.4rem;font-weight:800}
</style>
