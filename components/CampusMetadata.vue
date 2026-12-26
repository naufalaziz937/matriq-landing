<script setup>
const details=defineModel({type:Object,required:true})
function update(key,value){details.value={...details.value,[key]:value}}
const fields={kode:'Kode perguruan tinggi',website:'Situs resmi',logo:'URL logo',verifikasi:'Tanggal verifikasi'}
const lists={alias:'Alias pencarian',jalur:'Jalur dan tahun (misalnya SNBP 2026)',sumber:'URL sumber resmi'}
function lines(key,event){
 const values=event.target.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 update(key,[...new Set(values)])
}
</script>
<template>
<fieldset class="space-y-3 text-sm text-on-surface">
<legend class="font-bold">Direktori nasional</legend>
<CampusLogo :src="details.logo" :size="44"/>
<p v-if="details.kode_lama">Kode lama {{details.kode_lama}}</p>
<label v-for="(title,key) in fields" :key="key" class="block">{{title}}
<input class="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low p-2" :value="details[key]" :type="key==='kode'?'text':key==='verifikasi'?'date':'url'" :pattern="key==='kode'?'[0-9]{1,12}':undefined" @input="update(key,$event.target.value)">
</label>
<label class="flex items-center gap-2"><MatriqSwitch :model-value="!!details.ptkn" @update:model-value="update('ptkn',$event)" />Keagamaan negeri</label>
<p>Satu entri per baris untuk setiap daftar berikut.</p>
<label v-for="(title,key) in lists" :key="key" class="block">{{title}}
<textarea :value="details[key]?.join('\n')" rows="3" class="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low p-2" @change="lines(key,$event)" />
</label>
</fieldset>
</template>
