<script setup>
import {usePlanning} from '~/composables/usePlanning'
import CampaignBanner from './CampaignBanner.vue'
const {call}=usePlanning('campaign')
const rows=ref([])
let expiry,disposed=false
async function refresh(){
 const result=await call('active')
 if(disposed)return
 rows.value=(result?.rows||[]).filter(x=>x.ends>Date.now())
 clearTimeout(expiry)
 if(rows.value.length)expiry=setTimeout(refresh,Math.min(2147483647,Math.min(...rows.value.map(x=>x.ends))-Date.now()+50))
}
onMounted(refresh)
onBeforeUnmount(()=>{disposed=true;clearTimeout(expiry)})
</script>
<template><CampaignBanner v-for="c in rows" :key="c.id" :item="c"/></template>
