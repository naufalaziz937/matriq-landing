<script setup>
import {Bookmark} from 'lucide-vue-next'
import {useAuthStore} from '~/stores/api/auth'
import {usePlanning} from '~/composables/usePlanning'
const props=defineProps({kind:String,item:[String,Number]})
const auth=useAuthStore(),{call,error,busy}=usePlanning('saved')
const cache=useState('bookmarks-'+auth.user?.user_id,()=>({}))
const key=computed(()=>props.kind+'/'+props.item)
const label=computed(()=>cache.value[key.value]===true?'Hapus dari koleksi':'Simpan ke koleksi')
let active=false
async function sync(){
 if(!active)return
 const id=key.value
 cache.value[id]=null
 await nextTick()
 if(busy.value)return
 const keys=Object.keys(cache.value).filter(k=>cache.value[k]===null).slice(0,300)
 if(!keys.length)return
 for(const k of keys)cache.value[k]='pending'
 const res=await call('states',{keys})
 for(const k of keys)if(cache.value[k]==='pending')cache.value[k]=res?res.includes(k):undefined
 if(active&&key.value!==id&&cache.value[key.value]===null)sync()
}
onMounted(()=>{active=true;sync()})
onUnmounted(()=>{active=false})
watch(key,sync)
async function toggle(){
 const id=key.value
 if(typeof cache.value[id]!=='boolean')return sync()
 const res=await call(cache.value[id]?'remove':'add',{kind:props.kind,ref:String(props.item)})
 if(typeof res==='boolean')cache.value[id]=res
 if(id!==key.value)sync()
}
</script>
<template>
<button type="button" :disabled="busy||cache[key]==='pending'" :aria-pressed="cache[key]===true" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-100 px-3 text-sm font-bold text-blue-950" @click="toggle"><Bookmark :size="18" :fill="cache[key]===true?'currentColor':'none'"/>{{label}}</button>
<span v-if="error" role="alert">{{error}}</span>
</template>
