<script setup>
import {NuxtLink} from '#components'
import {ArrowUpRight,Sparkles,Star} from 'lucide-vue-next'
import {settings,palette} from './event'
const props=defineProps({item:Object,preview:Boolean,mobile:Boolean})
const b=computed(()=>settings(props.item))
const href=computed(()=>({practice:'/practice/start',quiz:'/quiz',play:'/play',roadmap:'/roadmap'})[b.value.destination]||'/wrapped?campaign='+props.item.id)
const style=computed(()=>{
 const bg=props.item.color, cfg=b.value, paint=palette(bg,cfg)
 const colors=cfg.colors.map((c,i)=>c+' '+i*50/cfg.colors.length+'% '+(i+1)*50/cfg.colors.length+'%').join(',')
 return {
   '--edge':cfg.width+'px','--step':cfg.colors.length*13+'px',
   '--stripe':'repeating-linear-gradient(135deg,'+colors+')',
   '--speed':({slow:5,normal:3.2,fast:1.8})[cfg.speed]+'s',
   '--title':paint.title,'--caption':paint.text,
   '--base':cfg.gradient?'linear-gradient(100deg,'+bg+','+cfg.gradient+')':bg,
   '--shade':paint.shade?'#000a':'transparent'
 }
})
function rate(e,n){
 for(const a of e.currentTarget.querySelector('.rim').getAnimations({subtree:true}))a.updatePlaybackRate(n)
}
</script>
<template>
<component :is="preview?'section':NuxtLink" :to="preview?undefined:href" class="campaign-banner" :style="style" :title="item.title+' · '+item.cta" @pointerenter="rate($event,1.5)" @pointerleave="rate($event,1)">
 <span class="rim" :class="{flow:b.animated}" aria-hidden="true"><i/><i/><i/><i/></span>
 <span class="surface">
   <picture v-if="b.icon==='media'&&(item.desktop||item.mobile)"><source v-if="item.mobile" :media="preview?(mobile?'all':'not all'):'(max-width:640px)'" :srcset="item.mobile"><img :src="item.desktop||item.mobile" loading="lazy" alt=""></picture>
   <Sparkles v-else-if="b.icon==='spark'" aria-hidden="true" class="spark"/>
   <Star v-else-if="b.icon==='star'" aria-hidden="true" class="spark"/>
   <span class="words"><strong>{{item.title}}</strong><span>{{item.cta}}</span></span>
   <ArrowUpRight class="out" aria-hidden="true"/>
 </span>
</component>
</template>
<style scoped>
.campaign-banner{position:relative;isolation:isolate;display:grid;width:100%;height:62px;min-width:0;container-type:inline-size;border-radius:1rem;overflow:hidden;padding:var(--edge);box-shadow:0 3px 0 #10205228;background:var(--title)}
.rim,.rim i{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.rim i:nth-child(1){clip-path:polygon(0 0,100% 0,calc(100% - 18px) 18px,18px 18px)}
.rim i:nth-child(2){clip-path:polygon(100% 0,100% 100%,calc(100% - 18px) calc(100% - 18px),calc(100% - 18px) 18px)}
.rim i:nth-child(3){clip-path:polygon(0 100%,100% 100%,calc(100% - 18px) calc(100% - 18px),18px calc(100% - 18px))}
.rim i:nth-child(4){clip-path:polygon(0 0,18px 18px,18px calc(100% - 18px),0 100%)}
.rim i:before{content:'';position:absolute;inset:calc(-1 * var(--step));background:var(--stripe) 0 0/var(--step) var(--step)}
.rim i:nth-child(2):before{scale:-1 1}
.rim i:nth-child(3):before{scale:-1 -1}
.rim i:nth-child(4):before{scale:1 -1}
.rim i:nth-child(1),.rim i:nth-child(3){--dx:var(--step);--dy:0px}
.rim i:nth-child(2),.rim i:nth-child(4){--dy:var(--step);--dx:0px}
.flow i:before{animation:flow var(--speed) linear infinite}

@keyframes flow{to{transform:translate(var(--dx),var(--dy))}}
.surface{position:relative;display:flex;align-items:center;gap:14px;min-width:0;padding:0 18px;background:var(--base);box-shadow:inset 0 0 0 80px var(--shade);border-radius:calc(1rem - var(--edge));color:var(--title)}
.surface svg,.surface picture{flex:none}
.spark{width:25px;height:25px;fill:currentColor;stroke-width:1.6}
.surface img{height:36px;width:36px;object-fit:contain;border-radius:.55rem}
.words{display:flex;align-items:baseline;min-width:0;flex:1;gap:16px;line-height:1.25}
.words strong,.words span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.words strong{font-size:1.15rem;font-weight:950;letter-spacing:-.03em}
.words span{font-size:.9rem;font-weight:650;color:var(--caption)}
.out{transition:transform .2s}
a.campaign-banner{cursor:pointer;transition:transform .18s ease,box-shadow .18s ease;text-decoration:none}
a.campaign-banner:focus-visible{outline:3px solid #1746ba;outline-offset:4px}
@container(max-width:560px){
 .surface{padding:0 12px;gap:10px}
 .words{display:grid;gap:1px;grid-template-columns:minmax(0,1fr)}
 .words strong{font-size:1rem}
 .words span{font-size:.8rem}
 .spark,.out{width:20px}
}
@media(hover:hover){a.campaign-banner:hover{transform:translateY(-2px);box-shadow:0 5px 0 #10205230}a:hover .out{transform:translate(2px,-2px)}}
a.campaign-banner:active{transform:translateY(1px);box-shadow:none}
@media(prefers-reduced-motion:reduce){.flow i:before{animation:none}.campaign-banner,.out{transition:none!important;transform:none!important}}
</style>
