<script setup>
import {usePlanning} from '~/composables/usePlanning'
import CampaignBanner from './CampaignBanner.vue'
const {call,busy}=usePlanning('campaign')
const rows=ref([])
let timer,disposed=false,offset=0
function prune(){
 rows.value=rows.value.filter(x=>x.ends>Date.now()+offset)
}
async function refresh(){
 if(disposed||busy.value)return
 clearTimeout(timer)
 prune()
 const result=await call('active')
 if(disposed)return
 if(result){
   offset=(result.now||Date.now())-Date.now()
   rows.value=result.rows
 }
 prune()
 const times=rows.value.map(x=>x.ends)
 if(result?.next)times.push(result.next)
 if(!result)times.push(Date.now()+offset+60000)
 if(times.length)timer=setTimeout(refresh,Math.min(2147483647,Math.max(100,Math.min(...times)-Date.now()-offset+30)))
}
function visible(){if(!document.hidden)refresh()}
onMounted(()=>{refresh();document.addEventListener('visibilitychange',visible)})
onBeforeUnmount(()=>{disposed=true;clearTimeout(timer);document.removeEventListener('visibilitychange',visible)})
</script>
<template><CampaignBanner v-for="c in rows" :key="c.id" :item="c"/></template>
