<script setup>
import {calculate} from '~/utils/calculate'
import {useDraggable} from '@vueuse/core'
const box=ref(),handle=ref(),opened=ref(false),expr=ref(''),error=ref(''),history=ref([])
const {x,y}=useDraggable(box,{handle,preventDefault:true})
function launch(){
 x.value=Math.max(5,window.innerWidth-352);y.value=Math.max(8,Math.min(90,innerHeight-565))
 opened.value=true
}
function press(k){
 error.value=''
 if(k==='AC'){expr.value='';history.value=[]}
 else if(k==='⌫')expr.value=expr.value.slice(0,-1)
 else if(k==='='){
 try{const n=calculate(expr.value);history.value=[{text:expr.value,n},...history.value].slice(0,10);expr.value=String(n)}
 catch(e){error.value=e.message}
 }else expr.value=(expr.value+k).slice(0,140)
}
</script>
<template>
<button type="button" @click="launch">Kalkulator</button>
<Teleport to="body"><aside v-show="opened" ref="box" class="calc-panel" :style="{left:`clamp(4px, ${x}px, calc(100vw - min(20rem,96vw)))`,top:`clamp(4px, ${y}px, 45dvh)`}" aria-label="Kalkulator latihan" @keydown.esc="opened=false">
<div class="flex justify-between"><strong ref="handle" class="flex-1 cursor-move touch-none py-3">Kalkulator</strong><button aria-label="Tutup kalkulator" @click="opened=false">×</button></div>
<input v-model="expr" aria-label="Perhitungan" maxlength="140" class="w-full rounded-lg bg-blue-50 p-3 text-right text-xl font-bold" @keydown.enter="press('=')">
<p role="alert" v-if="error">{{error}}</p>
<div class="my-3 grid grid-cols-4 gap-2"><button v-for="k in ['AC','⌫','(',')','√','^','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','0',',','/','=']" :key="k" @click="press(k)">{{k}}</button></div>
<details><summary>Riwayat · {{history.length}}</summary><button v-for="(h,i) in history" :key="i" class="block w-full break-all" @click="expr=h.text">{{h.text}} = {{h.n}}</button></details>
</aside></Teleport>
</template>
<style scoped>
.calc-panel{position:fixed;z-index:85;width:min(20rem,96vw);max-height:74dvh;overflow:auto;background:white;border:var(--ink-line);border-radius:1rem;padding:.85rem;box-shadow:var(--press-shadow);color:#142c51}
.calc-panel button{border:1px solid #809cc7;border-radius:.6rem;min-height:44px;min-width:44px;font-weight:bold}
.calc-panel button:hover,.calc-panel button:last-child{background:#ffda55}
</style>
