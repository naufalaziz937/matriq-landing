<script setup>
import {X,Plus,Send} from 'lucide-vue-next'
const props=defineProps({row:Object})
const emit=defineEmits(['close','saved'])
const dialog=ref()
const {api,error,busy}=useCommunity('/admin/broadcasts')
const {api:query,error:lookupError,busy:searching}=useCommunity('/admin/broadcasts')
const {api:preview,error:countError}=useCommunity('/admin/broadcasts')
const f=props.row
const form=reactive(f?{...f,mode:f.scheduled?'schedule':'draft',scheduled:f.scheduled?local(f.scheduled):''}:
 {nonce:crypto.randomUUID(),category:'Announcement',priority:'Normal',icon:'Bell',audience:'',mode:'draft'})
const selected=ref(f?.selected||[])
const search=ref(''),targets=ref([]),targetPage=ref(0),count=ref(0)
const audience=computed(()=>({audience:form.audience,target:form.target,recipients:selected.value.map(t=>t.id),category:form.category}))
const user=computed(()=>form.audience==='user')
function local(s){
 const d=new Date(s)
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
watch(()=>form.audience,()=>{form.target=null;selected.value=[];search.value='';targets.value=[]},{flush:'sync'})
let request=0
async function lookup(n=0){
 const id=++request
 const result=await query('targets',{audience:form.audience,search:search.value,page:n})
 if(id===request){targets.value=result||[];targetPage.value=n}
}
watch([()=>form.audience,search],(_,__,cleanup)=>{
 request++
 targets.value=[]
 if(form.audience==='class'||(user.value&&search.value)){
 const timer=setTimeout(()=>lookup(),220)
 cleanup(()=>clearTimeout(timer))
 }
},{immediate:true})
watch(audience,async (data,_,cleanup)=>{
 count.value=0
 if(!data.audience||(user.value?!data.recipients.length:data.audience!=='all'&&!data.target))return
 let valid=true
 cleanup(()=>{valid=false})
 count.value=null
 const result=await preview('count',data)
 if(valid)count.value=result||0
},{immediate:true,flush:'sync'})
async function save(){
 if(!count.value||busy.value)return
 const label=form.mode==='schedule'?'Jadwalkan':'Kirim'
 if(form.mode!=='draft'&&!confirm(label+' notifikasi untuk '+count.value+' penerima'+(form.audience==='all'?' (semua pengguna)':'')+'?'))return
 const rows=await api('save',{...form,...audience.value,scheduled:form.mode==='schedule'?new Date(form.scheduled).toISOString():''})
 if(rows)emit('saved',form.mode==='draft'?'Draft disimpan.':form.mode==='schedule'?'Pesan dijadwalkan.':'Pesan masuk antrean pengiriman.')
}
onMounted(()=>dialog.value.showModal())
</script>
<template>
<Teleport to="body">
<dialog ref="dialog" class="mq compose" aria-labelledby="notice-heading" @cancel.prevent="!busy&&emit('close')">
<div class="line between"><h2 id="notice-heading">Kirim notifikasi</h2><button type="button" aria-label="Tutup" :disabled="busy" @click="emit('close')"><X :size="18"/></button></div>
<form class="stack" @submit.prevent="save">
<label class="field">Judul<input v-model.trim="form.title" required maxlength="150" /></label>
      <label class="field">Pesan<textarea v-model.trim="form.message" required maxlength="5000" /></label>
      <div class="fields">
        <label class="field"
          >Kategori<select v-app-select v-model="form.category">
            <option v-for="c in communityCategories">{{ c }}</option>
          </select></label
        >
        <label class="field"
          >Prioritas<select v-app-select v-model="form.priority">
            <option>Normal</option>
            <option>Penting</option>
            <option>Segera</option>
          </select></label
        >
        <label class="field"
          >Ikon<select v-app-select v-model="form.icon">
            <option value="Bell">Lonceng</option>
            <option value="BookOpen">Buku</option>
            <option value="Trophy">Piala</option>
            <option value="Info">Informasi</option>
          </select></label
        >
        <label class="field"
          >Tautan internal<input v-model.trim="form.link" placeholder="/dashboard" maxlength="255"
        /></label>
        <label class="field"
          >Penerima<select v-app-select
            v-model="form.audience"
            required
          >
            <option value="">Pilih penerima</option><option value="all">Semua pengguna</option>
            <option value="user">Pengguna</option>
            <option value="class">Kelas</option>
            <option value="role">Peran</option>
          </select></label
        >
        <label v-if="form.audience === 'role'" class="field"
          >Peran<select v-app-select v-model.number="form.target" required>
            <option value="">Pilih peran</option><option value="1">Admin</option>
            <option value="2">Siswa</option>
            <option value="3">Tutor</option>
          </select></label
        >
      </div>

<template v-if="user || form.audience==='class'">
 <div v-if="user&&selected.length" class="line">
 <button v-for="t in selected" :key="t.id" type="button" class="chip" :aria-label="'Hapus '+t.name" @click="selected=selected.filter(x=>x.id!==t.id)">{{t.name||t.handle}} <X :size="14"/></button>
 </div>
 <label class="field">{{user?'Cari nama atau username':'Cari nama kelas'}}<input v-model.trim="search" type="search" maxlength="80" @keydown.enter.prevent="lookup()"/></label>
 <p v-if="searching" role="status">Mencari…</p>
 <template v-if="user">
 <p v-if="search&&!targets.length&&!searching">Tidak ada hasil.</p>
 <div class="results">
 <button type="button" v-for="t in targets" :key="t.id" :disabled="selected.some(x=>x.id===t.id)||selected.length>=100" @click="selected.push(t)">
 <MatriqAvatar :name="t.name||t.handle" :src="t.photo" :size="32"/>
 <span>{{t.name}} <small v-if="t.handle">@{{t.handle}}</small></span><Plus :size="16"/></button>
 </div>
 </template>
 <select v-else v-app-select v-model.number="form.target" aria-label="Pilih penerima" required>
 <option value="">Pilih kelas</option><option v-if="form.target&&!targets.some(t=>t.id===form.target)" :value="form.target">Kelas #{{form.target}}</option>
 <option v-for="t in targets" :key="t.id" :value="t.id">{{t.label}}</option></select>
 <CommunityPager :page="targetPage" :count="targets.length" @change="lookup"/>
</template>
<div class="fields">
        <label class="field"
          >Pengiriman<select v-app-select v-model="form.mode">
            <option value="draft">Draft</option>
            <option value="now">Sekarang</option>
            <option value="schedule">Terjadwal</option>
          </select></label
        >
        <label v-if="form.mode === 'schedule'" class="field"
          >Waktu lokal<input v-model="form.scheduled" type="datetime-local" required
        /></label>
      </div>

<p v-if="error||countError||lookupError" role="alert">{{error||countError||lookupError}}</p>
<div class="line between">
<strong role="status">{{count===null?'Menghitung…':count+' penerima'}}</strong>
<button type="submit" class="primary" :disabled="busy||!count"><Send :size="16"/>{{busy?'Memproses…':form.mode==='now'?'Kirim':'Simpan'}}</button>
</div>
</form>
</dialog>
</Teleport>
</template>
<style scoped>
dialog.compose{width:min(38rem,94vw);max-height:90dvh;margin:auto;padding:clamp(1rem,3vw,1.5rem);background:var(--learn-surface);color:var(--learn-ink);border:2px solid var(--mq-panel-outline);border-radius:1.15rem;box-shadow:4px 5px var(--mq-shadow);overscroll-behavior:contain}
.compose::backdrop{background:#0a143aaa}
.compose form{margin-top:.75rem;gap:.8rem}
.compose .fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
.compose .results{max-height:10rem;overflow:auto}
.compose .results button,.compose .chip{display:flex;align-items:center;gap:.5rem}
.compose .results button{width:100%;text-align:left;justify-content:flex-start}
.compose .results small{color:var(--learn-muted)}
.compose .results svg{margin-left:auto}
@media(max-width:490px){.compose .fields{grid-template-columns:1fr}}
</style>
