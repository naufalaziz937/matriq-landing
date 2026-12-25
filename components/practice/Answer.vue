<script setup>
import RichText from './RichText.vue'
const props=defineProps({kind:String,options:Array,modelValue:{type:String,default:''},locked:Boolean})
const emit=defineEmits(['update:modelValue'])
const letters='ABCDE'
const shortcuts=useState('study-keys', () => true)
const uid=useId()
function set(value){emit('update:modelValue',value)}
function multi(k){set([...letters].filter(c=>c===k?!props.modelValue.includes(k):props.modelValue.includes(c)).join(''))}
function row(i,k){
 const values=Array.from({length:props.options.length},(_,j)=>props.modelValue[j]||'-')
 values[i]=k
 set(values.join(''))
}
const formats={integer:'Bilangan bulat',decimal:'Desimal, misalnya 0,25',fraction:'Pecahan atau desimal, misalnya 1/4',text:'Teks tanpa membedakan huruf besar',exact:'Teks sesuai format, termasuk huruf besar'}
</script>
<template>
<fieldset :disabled="locked" class="ut-answer">
<legend>{{kind==='short'?'Isian singkat':kind==='matrix'?'Pilih satu kategori per pernyataan':kind==='multi'?'Pilih semua jawaban yang tepat':'Pilih satu jawaban'}}</legend>
<label v-if="kind==='short'">{{formats[options[0].format]}}<input type="text" maxlength="250" :value="modelValue" aria-label="Jawaban" autocomplete="off" @input="set($event.target.value)"></label>
<template v-else-if="kind==='matrix'">
<div v-for="(o,i) in options" :key="o.key" class="statement">
<RichText :text="o.text"/><div class="columns">
<label v-for="(label,j) in options[0].labels" :key="j" :class="{chosen:modelValue[i]===letters[j]}"><input type="radio" :name="uid+i" :checked="modelValue[i]===letters[j]" @change="row(i,letters[j])">{{label}}</label>
</div></div></template>
<template v-else>
<label v-for="o in options" :key="o.key" :class="{chosen:modelValue.includes(o.key)}">
<input :type="kind==='multi'?'checkbox':'radio'" :aria-keyshortcuts="shortcuts ? o.key : undefined" :name="uid" :checked="modelValue.includes(o.key)" @change="kind==='multi'?multi(o.key):set(o.key)">
<b>{{o.key}}</b><RichText :text="o.text"/><img v-if="o.image_url" :src="o.image_url" alt="Gambar opsi" loading="lazy">
</label>
</template>
</fieldset>
</template>
<style scoped>
.ut-answer{min-width:0;display:grid;gap:.7rem;margin-block:1.2rem}
legend{font-weight:800;margin-bottom:.75rem}
label,.statement{display:flex;align-items:center;gap:.75rem;padding:.85rem;border:1px solid #9fb1cc;border-radius:.85rem;min-width:0;cursor:pointer;overflow-wrap:anywhere}
label:hover{background:#f1f6ff}.chosen{background:#e5efff;border:2px solid #184dbc}
.statement,label:has(input[type=text]){display:grid;cursor:default}
.columns{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9rem,100%),1fr));gap:.45rem}
input{accent-color:#184dbc;flex-shrink:0;width:1.15rem;height:1.15rem}
input[type=text]{border:1px solid #7487a3;padding:.75rem;width:100%;height:auto;border-radius:.6rem}
</style>
