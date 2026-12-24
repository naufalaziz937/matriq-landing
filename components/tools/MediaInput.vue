<script setup>
import {useAuthStore} from '~/stores/api/auth'
const props=defineProps({label:String,video:Boolean,multiple:Boolean})
const emit=defineEmits(['uploaded','busy'])
const auth=useAuthStore(),baseURL=useRuntimeConfig().public.apiBase
const busy=ref(false),error=ref('')
async function upload(e){
 busy.value=true;emit('busy',true);error.value=''
 try{
 for(const file of Array.from(e.target.files)){
 if(file.size>4000000){error.value='Batas ukuran 4 MB per berkas.';break}
 const body=new FormData()
 body.append('op','upload')
 body.append(props.video?'study_video':'study_image',file)
 const scope=Number(auth.user.role)===1?'admin':'tutor'
 const res=await $fetch('/'+scope+'/reference',{baseURL,method:'POST',headers:{Authorization:'Bearer '+auth.token},body,retry:0})
 emit('uploaded',res.data.url)
 }
 }catch(err){error.value=err.data?.message||'Unggahan gagal. Coba lagi.'}
 finally{busy.value=false;emit('busy',false);e.target.value=''}
}
</script>
<template><label>{{label}} · maks. 4 MB<input type="file" :disabled="busy" :multiple="multiple" :accept="video?'video/mp4':'image/png,image/jpeg,image/webp'" @change="upload"><progress v-if="busy"/><span v-if="error" role="alert">{{error}}</span></label></template>
