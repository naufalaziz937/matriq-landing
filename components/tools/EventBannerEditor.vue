<script setup>
import {preset,palette} from './event'
const {item}=defineProps({item:{type:Object,required:true}})
const b=computed(()=>item.banner)
const paint=computed(()=>palette(item.color,b.value))
function reset(){
 item.color='#123aa8'
 Object.assign(b.value,preset(),{titleColor:'#ffdf57',textColor:'#ffffff'})
}
function move(i,delta){
 const a=b.value.colors
 a.splice(i+delta,0,...a.splice(i,1))
}
</script>
<template>
<fieldset class="grid min-w-0 gap-3">
 <legend class="mb-2 font-black">Tampilan banner</legend>
 <button type="button" class="sun justify-self-start" @click="reset">Gunakan preset Matriq Wrapped</button>
 <div class="grid grid-cols-2 gap-3">
  <label>Latar<input type="color" v-model="item.color"></label>
  <label>Ikon<select v-app-select v-model="b.icon"><option value="spark">Kilau</option><option value="star">Bintang</option><option value="media">Gambar unggahan</option><option value="none">Tanpa ikon</option></select></label>
  <div v-for="(label,key) in {gradient:'Gradasi',titleColor:'Warna judul',textColor:'Warna teks'}" :key="key">
   <label class="!flex items-center"><input type="checkbox" :checked="!!b[key]" @change="b[key]=$event.target.checked?(key==='gradient'?item.color:paint[key==='titleColor'?'title':'text']):null">{{label}}</label>
   <input v-if="b[key]" type="color" v-model="b[key]" :aria-label="label+' pilihan'">
  </div>
 </div>
 <p v-if="paint.shade||b.titleColor&&paint.title!==b.titleColor||b.textColor&&paint.text!==b.textColor" class="text-sm font-semibold">Kontras disesuaikan otomatis agar tulisan tetap terbaca.</p>
 <h3 class="font-extrabold">Urutan warna bingkai</h3>
 <div v-for="(_,i) in b.colors" :key="i" class="grid grid-cols-[minmax(0,1fr)_44px_44px_auto] items-center gap-2">
  <input type="color" v-model="b.colors[i]" :aria-label="'Warna '+(i+1)">
  <button type="button" :disabled="!i" :aria-label="'Naikkan warna '+(i+1)" @click="move(i,-1)">↑</button>
  <button type="button" :disabled="i===b.colors.length-1" :aria-label="'Turunkan warna '+(i+1)" @click="move(i,1)">↓</button>
  <button type="button" :disabled="b.colors.length<=2" @click="b.colors.splice(i,1)">Hapus</button>
 </div>
 <button type="button" :disabled="b.colors.length>=6" @click="b.colors.push('#ffffff')">Tambah warna</button>
 <label class="!flex items-center"><input type="checkbox" v-model="b.animated">Animasi bingkai</label>
 <div class="grid grid-cols-2 gap-3">
  <label>Kecepatan<select v-app-select v-model="b.speed" :disabled="!b.animated"><option value="slow">Lambat</option><option value="normal">Normal</option><option value="fast">Cepat</option></select></label>
  <label>Ketebalan<select v-app-select v-model="b.width"><option v-for="n in [2,3,4]" :key="n" :value="n">{{n}} px</option></select></label>
 </div>
</fieldset>
</template>
<style scoped>
fieldset button{white-space:nowrap}
input[type=color]{padding:3px!important;cursor:pointer}
</style>
