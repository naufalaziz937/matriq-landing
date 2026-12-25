<script setup>
definePageMeta({ layout: 'personal' })
import { useProfileStore } from '~/stores/api/profile'
import { Camera, Eye, ArrowUp, ArrowDown, Save } from 'lucide-vue-next'
import { profileLabels, profileConfig } from '~/utils/showcase'
const { api, error, notice, busy, role } = useCommunity('/showcase')
const data = ref(),
  handle = ref(''),
  config = ref(),
  viewer = ref('public')
const uploading = ref(false)
const profile = useProfileStore()
const saved = useState('savedShowcase',()=>null)
const tab = ref('Identitas')
const identity = ['name','photo','bio']
const extras = computed(()=>config.value.order.filter(k=>!identity.includes(k)))
const switchable = computed(()=>extras.value.filter(k=>k!=='cover'))
const disabled = computed(()=>busy.value || uploading.value || profile.isUploadingPhoto)
const photoMessage=ref('')
async function changePhoto(event){
  const file=event.target.files?.[0]
  event.target.value=''
  if(!file)return
  photoMessage.value=''
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880){
    photoMessage.value='Pilih JPG, PNG, atau WebP hingga 5 MB.'
    return
  }
  try{
    const result=await profile.uploadPhoto(file)
    data.value.values.photo=result.user.foto_profile
    photoMessage.value='Foto akun diperbarui.'
  }catch{photoMessage.value=profile.error||'Foto belum tersimpan.'}
}
async function load(){
  const d=await api('own')
  if(!d)return
  data.value=d
  handle.value=d.handle
  const c=profileConfig(d)
  c.order=[...identity,'cover',...c.order.filter(k=>![...identity,'cover'].includes(k))]
  c.hidden=Array.isArray(c.hidden)?[...c.hidden]:[]
  c.visibility={...c.visibility,name:'public',photo:'public',bio:'public'}
  config.value=c
}
function toggle(key,on){
  const c=config.value
  c.hidden=on?c.hidden.filter(k=>k!==key):[...c.hidden,key]
  if(!on)c.visibility[key]='private'
}
function move(key,delta){
  const order=config.value.order
  const index=order.indexOf(key)
  order.splice(index+delta,0,...order.splice(index,1))
}
async function save(){
  if(disabled.value)return
  error.value=''
  const name=handle.value.trim().replace(/^@/,'').toLowerCase()
  if(!/^[a-z][a-z0-9._]{2,23}$/.test(name) || config.value.name.includes('@') ||
    [config.value.name,config.value.bio].some(x=>/\S+@\S+\.\S+|(?:\d[ .()+-]*){8,}/.test(x))){
    tab.value='Identitas'
    error.value='Periksa username dan hapus email atau nomor telepon dari profil publik.'
    return
  }
  const result=await api('save',{handle:name,config:config.value,publishIdentity:true})
  if(!result)return
  saved.value=result
  await navigateTo('/profile',{replace:true})
}
const preview=computed(()=>{
  const c=config.value
  const values={...data.value.values,name:c.name||handle.value.replace(/^@/,''),bio:c.bio,cover:c.cover}
  for(const k of ['badges','achievements'])values[k]=data.value.earned.filter(x=>c[k].includes(x.id))
  for(const k of extras.value)if(c.hidden.includes(k)||!['public',viewer.value].includes(c.visibility[k]))delete values[k]
  return {values,handle:handle.value.replace(/^@/,'').toLowerCase(),order:c.order}
})
onMounted(load)
</script>
<template>
  <div class="mq stack editor">
    <div class="line between"><h1>Edit profil</h1><NuxtLink to="/profile">Kembali ke profil</NuxtLink></div>
    <CommunityState v-if="!config" shape="profile" :busy="busy" :error="error" @retry="load"/>
    <form v-else class="stack" @submit.prevent="save">
      <nav class="tabs" aria-label="Pengaturan profil">
        <button v-for="t in ['Identitas','Showcase','Privasi']" :key="t" type="button" :aria-pressed="tab===t" @click="tab=t">{{t}}</button>
      </nav>
      <p class="public-info">Saat kamu menyimpan, nama tampilan, username, foto, dan bio menjadi publik bagi siapa pun yang bisa membuka profilmu. Jangan sertakan kontak pribadi.</p>
      <section v-show="tab==='Identitas'" class="sheet stack">
        <div class="line">
          <MatriqAvatar :src="data.values.photo" :name="config.name||handle" :size="72"/>
          <div class="min-w-0 flex-1">
            <label class="btn relative overflow-hidden"><Camera :size="17"/> Ganti foto
              <input type="file" accept="image/jpeg,image/png,image/webp" class="absolute inset-0 opacity-0" :disabled="disabled" @change="changePhoto"/>
            </label>
            <small class="block mt-1" role="status">{{profile.isUploadingPhoto?'Mengunggah…':photoMessage||'Foto akun langsung diperbarui setelah diunggah.'}}</small>
          </div>
        </div>
        <div class="fields">
          <label class="field">Nama tampilan<input v-model.trim="config.name" maxlength="60" :placeholder="handle"/><small>Jika kosong, username menjadi nama tampilan.</small></label>
          <label class="field">Username<input v-model="handle" required minlength="3" maxlength="25" pattern="@?[a-zA-Z][a-zA-Z0-9._]{2,23}" aria-describedby="handle-rule" @invalid="tab='Identitas'"/>
            <small id="handle-rule">Awali dengan huruf. Gunakan 3–24 karakter, termasuk angka, titik, atau garis bawah.</small>
          </label>
        </div>
        <label class="field">Bio<textarea v-model="config.bio" rows="3" maxlength="280" placeholder="Ceritakan tujuan belajarmu"/></label>
        <CommunityImage v-model="config.cover" v-model:uploading="uploading" label="Gambar sampul"/>
      </section>
      <section v-if="tab==='Showcase'" class="sheet">
        <h2>Isi profil</h2>
        <p class="muted">Pilih dan urutkan bagian profil. Atur siapa yang bisa melihatnya di Privasi.</p>
        <div v-for="(k,i) in switchable" :key="k" class="row">
          <div class="line between">
            <label class="flex items-center font-bold"><MatriqSwitch :checked="!config.hidden.includes(k)" @change="toggle(k,$event.target.checked)"/>{{profileLabels[k]}}</label>
            <div class="line">
              <button type="button" :aria-label="'Naikkan '+profileLabels[k]" :disabled="!i" @click="move(k,-1)"><ArrowUp :size="16"/></button>
              <button type="button" :aria-label="'Turunkan '+profileLabels[k]" :disabled="i===switchable.length-1" @click="move(k,1)"><ArrowDown :size="16"/></button>
            </div>
          </div>
          <div v-if="['badges','achievements'].includes(k)&&!config.hidden.includes(k)" class="line mt-3">
            <small v-if="!data.earned.length">Belum ada pencapaian terbuka.</small>
            <label v-for="a in data.earned" :key="a.id"><input type="checkbox" v-model="config[k]" :value="a.id" :disabled="config[k].length>=6&&!config[k].includes(a.id)"/> {{a.name}}</label>
          </div>
        </div>
        <NuxtLink to="/account">Ubah PTN, prodi, dan target</NuxtLink>
      </section>
      <section v-if="tab==='Privasi'" class="sheet">
        <h2>Siapa yang bisa melihatnya?</h2>
        <p class="muted">Bagian privat hanya terlihat olehmu. Bagian yang dinonaktifkan di Showcase tetap tersembunyi.</p>
        <label v-if="role!==2"><MatriqSwitch v-model="config.listed"/> Izinkan tautan profil</label>
        <NuxtLink v-else to="/friends">Atur pencarian profil</NuxtLink>
        <div v-for="k in extras.filter(key=>!config.hidden.includes(key))" :key="k" class="row line between">
          <strong>{{profileLabels[k]}}</strong>
          <select v-app-select v-model="config.visibility[k]" class="!w-auto" :aria-label="'Privasi '+profileLabels[k]">
            <option value="private">Privat</option><option value="friends">Teman</option><option value="public">Publik</option>
          </select>
        </div>
      </section>
      <details class="stack">
        <summary><Eye :size="17"/> Pratinjau</summary>
        <div class="line my-3">Lihat sebagai
          <select v-app-select v-model="viewer" aria-label="Lihat sebagai" class="!w-auto">
            <option value="public">Publik</option><option value="friends">Teman</option>
          </select>
        </div>
        <ProfileDisplay :data="preview"/>
      </details>
      <footer class="save">
        <p v-if="error" role="alert">{{error}}</p>
        <button class="primary" :disabled="disabled"><Save :size="17"/>{{busy?'Menyimpan…':'Simpan profil'}}</button>
      </footer>
    </form>
  </div>
</template>
<style scoped>
.editor{max-width:900px}
.editor .fields{align-items:start}
.editor .field{align-content:start}
.editor .field input{height:46px}
.editor .row{padding-block:.65rem}
.editor .row button{padding:.4rem;width:44px}
.editor nav button{flex:1}
.editor .public-info{border-left:5px solid #285bff;padding:.6rem 1rem;background:var(--learn-surface);border-radius:0 .7rem .7rem 0;font-size:.9rem}
.editor label:focus-within.btn{outline:3px solid var(--focus)}
.save{position:sticky;bottom:0;z-index:3;display:flex;gap:1rem;align-items:center;justify-content:flex-end;background:var(--learn-surface);border-top:2px solid var(--learn-border);padding:.75rem .5rem calc(.75rem + env(safe-area-inset-bottom))}
.save p{flex:1;font-weight:700}
.save button{min-width:155px}
@media(max-width:520px){.save{flex-direction:column;gap:.4rem}.save button{width:100%}.editor nav button{padding-inline:.4rem}}
</style>
