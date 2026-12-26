<script setup lang="ts">
withDefaults(defineProps<{ shape?:string, ready?:boolean, paging?:boolean, rows?:number }>(),{shape:'list',rows:4})
</script>
<template>
  <div v-if="ready" class="mq-progress" role="status">{{ paging ? 'Memuat halaman…' : 'Memperbarui data…' }}</div>
  <div v-else role="status" class="mq-bones" :class="'bones-'+shape">
    <span class="sr-only">Memuat data…</span>
    <div v-for="n in rows" :key="n" aria-hidden="true">
      <i/><span><i/><i/></span><i/>
    </div>
  </div>
</template>
<style scoped>
.mq-bones{display:grid;gap:.8rem;min-width:0}
.mq-bones div{display:flex;align-items:center;gap:1rem;min-height:4.7rem;padding:1rem;background:var(--learn-surface);border-radius:var(--learn-radius);border:1px solid var(--learn-border)}
.mq-bones i{display:block;background:var(--bone);height:.8rem;border-radius:.5rem}
.mq-bones div>i:first-child{width:2.5rem;height:2.5rem;border-radius:50%}
.mq-bones div>i:last-child{width:15%;height:1.6rem}
.mq-bones div>span{flex:1;display:grid;gap:.65rem}
.mq-bones span i:first-child{width:68%}
.bones-table div>i:first-child{width:1rem;height:1rem;border-radius:.2rem}
.bones-table div>i:last-child{width:25%}
.bones-table div,.bones-leaderboard div{border-bottom:1px solid var(--learn-border)}
.bones-cards,.bones-dashboard{grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))}
.bones-cards div,.bones-dashboard div,.bones-profile div:first-of-type{border:1px solid var(--learn-border);min-height:10rem;flex-wrap:wrap}
.bones-cards div>i:last-child,.bones-dashboard div>i:last-child{width:100%}
.bones-profile div:first-of-type>i:first-child{width:5rem;height:5rem}
.bones-dashboard div:first-of-type{grid-column:1/-1;min-height:7rem}
.mq-progress{position:fixed;top:1rem;left:50%;transform:translateX(-50%);z-index:55;pointer-events:none;padding:.5rem 1rem;background:var(--learn-ink);color:var(--learn-bg);border-radius:2rem;font-size:.875rem;font-weight:700}
@media(prefers-reduced-motion:no-preference){.mq-bones i{animation:breathe 1.3s ease-in-out alternate infinite}}
@keyframes breathe{to{opacity:.48}}
</style>
