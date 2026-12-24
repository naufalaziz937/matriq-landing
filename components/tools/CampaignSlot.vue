<script setup>
import {usePlanning} from '~/composables/usePlanning'
import CampaignBanner from './CampaignBanner.vue'
const {call}=usePlanning('campaign')
const data=useState('active-wrapped',()=>({until:0,rows:[]}))
const rows=ref([])
let expiry
async function refresh(){
 if(data.value.until<Date.now()){
 const result=await call('active')
 if(result)data.value={until:Date.now()+60000,rows:result.rows}
 }
 rows.value=data.value.rows.filter(x=>x.ends>Date.now())
 clearTimeout(expiry)
 if(rows.value.length)expiry=setTimeout(refresh,Math.min(2147483647,Math.min(...rows.value.map(x=>x.ends))-Date.now()+50))
}
onMounted(refresh)
onBeforeUnmount(()=>clearTimeout(expiry))
</script>
<template><CampaignBanner v-for="c in rows" :key="c.id" :item="c"/></template>
