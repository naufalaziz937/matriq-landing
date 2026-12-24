<script setup>
import {NuxtLink} from '#components'
const props=defineProps({item:Object,preview:Boolean})
const ink=computed(()=>{
 const n=parseInt(props.item.color.slice(1),16)
 const c=[n>>16,n>>8&255,n&255].map(v=>v/255).map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4)
 return c[0]*.2126+c[1]*.7152+c[2]*.0722>.179?'#000':'#fff'
})
</script>
<template>
<component :is="preview?'section':NuxtLink" :to="preview?undefined:'/wrapped?campaign='+item.id" class="campaign-banner" :style="{background:item.color,color:ink}">
<picture><source v-if="item.mobile" media="(max-width:640px)" :srcset="item.mobile"><img :src="item.desktop||'/mascot/senang.svg'" loading="lazy" alt="" class="max-h-44 w-full object-contain"/></picture>
<h2 class="text-2xl font-black !text-inherit">{{item.title}}</h2>
<p class="text-sm">{{item.description}}</p>
<span class="inline-flex min-h-11 items-center rounded-xl border-2 border-blue-950 bg-white px-4 font-bold !text-blue-950">{{item.cta}}</span>
</component>
</template>
<style scoped>.campaign-banner{display:grid;justify-items:start;gap:.8rem;padding:1.25rem;border:var(--ink-line);box-shadow:var(--press-shadow);border-radius:1rem;overflow-wrap:anywhere}.campaign-banner picture{width:100%}
a.campaign-banner{transition:transform .16s ease,box-shadow .16s ease;text-decoration:none}
a.campaign-banner:focus-visible{outline:3px solid #1746ba;outline-offset:4px}
@media(hover:hover){a.campaign-banner:hover{transform:translateY(-2px)}}
a.campaign-banner:active{transform:translateY(2px);box-shadow:none}
@media(prefers-reduced-motion:reduce){a.campaign-banner{transition:none;transform:none!important}}
</style>
