<script setup>
const props=defineProps({row:Object})
const items=computed(()=>{try{return JSON.parse(props.row.gallery||'[]')}catch{return []}})
const dialog=ref(),big=ref(''),active=ref(-1)
function zoom(url){big.value=url;dialog.value.showModal()}
</script>
<template>
<div class="space-y-3">
<button v-if="row.diagram?.startsWith('https://res.cloudinary.com/')" type="button" @click="zoom(row.diagram)"><img :src="row.diagram" loading="lazy" class="max-h-60" :alt="'Diagram '+row.title"></button>
<div v-for="(m,i) in items" :key="m.url+i">
<button v-if="m.kind==='image'" type="button" @click="zoom(m.url)"><img :src="m.url" :alt="row.title+' · ilustrasi '+(i+1)" class="max-h-72" loading="lazy"></button>
<button v-else-if="active!==i" type="button" class="flex-col" @click="active=i"><img v-if="row.poster" :src="row.poster" alt="" loading="lazy" class="max-h-48">▶ Buka video {{i+1}}</button>
<video v-else-if="m.kind==='video'" controls playsinline preload="none" :poster="row.poster" :src="m.url" class="w-full max-h-96"/>
<iframe v-else-if="m.kind==='youtube'&&/^[\w-]{11}$/.test(m.url)" title="Video pembelajaran" loading="lazy" class="aspect-video w-full" :src="'https://www.youtube-nocookie.com/embed/'+m.url" allowfullscreen/>
</div>
<dialog ref="dialog" class="m-auto max-w-[96vw] rounded-xl p-3"><button type="button" @click="dialog.close()">Tutup gambar</button><img v-if="big" :src="big" :alt="row.title" class="max-h-[80dvh]"></dialog>
</div>
</template>
