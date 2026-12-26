<script setup>
import {Send,Users,MailCheck,Clock,BookOpen,Info,Trophy,Megaphone,Sparkles,Wrench,Inbox,X,RefreshCw} from 'lucide-vue-next'
const {api,busy,error,notice}=useCommunity('/admin/broadcasts')
const page=ref(0),form=ref(),detail=ref(),dialog=ref(),data=ref()
const filters=reactive({status:'',category:'',from:'',to:''})
const states={sent:'Terkirim',scheduled:'Terjadwal',draft:'Draft',failed:'Gagal'}
const categories={Announcement:Megaphone,'Feature Update':Sparkles,Maintenance:Wrench,Achievement:Trophy,Classroom:BookOpen}
const stats=[['sent','Terkirim',Send],['recipients','Penerima unik',Users],['reads','Dibaca',MailCheck],['scheduled','Terjadwal',Clock]]
const filtered=computed(()=>Object.values(filters).some(Boolean))
function target(n){
 return {all:'Semua pengguna',user:n.selected.map(t=>t.name||t.handle).join(', ')||'Pengguna tertentu',class:n.classroom||'Kelas',role:['','Admin','Siswa','Tutor'][n.role]}[n.audience]
}
function boundary(s,next=false){
 if(!s)return ''
 const d=new Date(s+'T00:00:00')
 if(next)d.setDate(d.getDate()+1)
 return d.toISOString()
}
let revision=0
async function load(n=0){
 const id=++revision
 if(filters.from&&filters.to&&filters.from>filters.to){error.value='Tanggal akhir mendahului tanggal awal.';return}
 const result=await api('history',{...filters,from:boundary(filters.from),to:boundary(filters.to,true),page:n})
 if(id===revision&&result){data.value=result;page.value=n}
}
function reset(){Object.keys(filters).forEach(k=>filters[k]='')}
function saved(message){
 form.value=null
 notice.value=message
 if(filtered.value)reset()
 else load()
}
async function show(n){detail.value=n;await nextTick();dialog.value.showModal()}
const refresh=()=>load()
watch(filters,refresh)
onMounted(()=>{refresh();window.addEventListener('mq-broadcast',refresh)})
onBeforeUnmount(()=>window.removeEventListener('mq-broadcast',refresh))
</script>
<template>
<div class="mq stack mailbook">
 <header class="line between">
 <h1>Riwayat notifikasi</h1>
 <div class="line"><button aria-label="Perbarui" title="Perbarui" :disabled="busy" @click="load(page)"><RefreshCw :size="17"/></button>
 <button v-if="!data||data.total||filtered" class="primary" @click="form={}"><Send :size="17"/>Tulis pesan</button></div>
 </header>
 <dl class="summary">
 <div v-for="[key,label,icon] in stats" :key="key"><dt><component :is="icon" :size="17"/>{{label}}</dt><dd>{{data?.[key]?.toLocaleString('id-ID')??'—'}}</dd></div>
 </dl>
 <div class="filters">
 <label class="field">Status<select v-app-select v-model="filters.status"><option value="">Semua</option><option v-for="(label,key) in states" :value="key">{{label}}</option></select></label>
 <label class="field">Kategori<select v-app-select v-model="filters.category"><option value="">Semua kategori</option><option v-for="c in communityCategories">{{c}}</option></select></label>
 <label class="field">Dari<input type="date" v-model="filters.from"/></label>
 <label class="field">Sampai<input type="date" v-model="filters.to"/></label>
 <button :disabled="!filtered" @click="reset">Reset</button>
 </div>
 <p v-if="filters.status==='failed'">Sistem belum mencatat kegagalan pengiriman secara terpisah.</p>
 <small v-if="filters.from||filters.to">Rentang mengikuti waktu kirim atau jadwal lokal. Draft tanpa tanggal tidak disertakan.</small>
 <CommunityState :ready="!!data" :busy="busy" :error="error" :notice="notice" @retry="load(page)"/>
 <NotificationComposer v-if="form" :row="form.id?form:undefined" @close="form=null" @saved="saved"/>
 <template v-if="data&&!error">
 <section v-if="data.rows.length" class="sheet ledger">
 <article v-for="n in data.rows" :key="n.id" class="entry">
 <div class="stamp" :data-category="n.category"><component :is="categories[n.category]||Info" :size="21"/></div>
 <div class="min-w-0"><small>{{n.category}}</small><h2>{{n.title}}</h2><p class="truncate">{{n.message}}</p><p class="truncate"><strong>Untuk</strong> {{target(n)}}</p></div>
 <div class="receipt"><span class="flag" :data-state="n.state">{{states[n.state]}}</span>
 <small v-if="n.sent||n.scheduled">{{communityDate(n.sent||n.scheduled)}}</small>
 <small v-if="n.sent">{{n.delivered}} terkirim · {{n.reads}} dibaca</small>
 <small v-else-if="n.expected!=null">Estimasi {{n.expected}} penerima</small>
 </div>
 <div class="line"><button @click="show(n)">Detail</button><button v-if="n.mine&&!n.sent" @click="form=n">Edit</button></div>
 </article>
 </section>
 <div v-else-if="!busy&&filters.status!=='failed'" class="blank">
 <Inbox :size="60" aria-hidden="true"/><h2>{{filtered?'Tidak ada hasil':'Belum ada notifikasi'}}</h2>
 <p>{{filtered?'Perluas rentang tanggal atau hapus filter.':'Pesan yang kamu kirim, jadwalkan, atau simpan akan muncul di sini.'}}</p>
 <button v-if="filtered" @click="reset">Hapus filter</button>
 <button v-else class="primary" @click="form={}"><Send :size="17"/>Kirim Notifikasi</button>
 </div>
 <MatriqPagination v-if="data.total>20" :page="page+1" :size="20" :total="data.total" @change="load($event-1)"/>
 </template>
 <dialog ref="dialog" aria-labelledby="mail-title" @close="detail=null">
 <div class="stack" v-if="detail"><div class="line between"><strong>{{detail.category}} · {{detail.priority}}</strong><button aria-label="Tutup detail" @click="dialog.close()"><X :size="18"/></button></div>
 <h2 id="mail-title">{{detail.title}}</h2><p class="whitespace-pre-wrap">{{detail.message}}</p>
 <p><strong>Untuk</strong> {{target(detail)}}</p>
 <p v-if="detail.selected.length">{{detail.selected.map(t=>t.handle?'@'+t.handle:'#'+t.id).join(', ')}}</p>
 <p>{{states[detail.state]}} {{detail.sent||detail.scheduled?communityDate(detail.sent||detail.scheduled):''}}</p>
 <p v-if="detail.sent">{{detail.delivered}} penerima · {{detail.reads}} dibaca</p>
 <p v-else-if="detail.expected!=null">Estimasi saat ini {{detail.expected}} penerima aktif sesuai preferensi kategori.</p>
 <NuxtLink v-if="detail.link" :to="detail.link">{{detail.link}}</NuxtLink>
 </div>
 </dialog>
</div>
</template>
<style scoped>
.summary,.filters,.entry{display:grid;gap:1rem;align-items:center}
.summary{grid-template-columns:repeat(4,1fr);padding:1rem 0;border-block:1px solid var(--learn-border)}
.summary dt{display:flex;align-items:center;gap:.5rem;font-weight:650;font-size:.85rem;color:var(--learn-muted)}
.summary dd{font-size:1.6rem;font-weight:850;font-variant-numeric:tabular-nums}
.filters{grid-template-columns:1fr 1.35fr 1fr 1fr auto;align-items:end}
.filters>*{min-width:0}
.ledger{padding:0 1rem}
.entry{grid-template-columns:auto minmax(0,1fr) minmax(12rem,auto) auto;padding:1rem 0}
.entry+.entry{border-top:1px solid var(--learn-border)}
.entry p,.entry small{font-size:.84rem;color:var(--learn-muted)}
.receipt,.blank{display:grid;justify-items:start;gap:.35rem}
.stamp,.flag,.blank svg:first-child{border:2px solid #151b45;border-radius:.8rem;background:#285bff;color:white;box-shadow:2px 2px #151b45;padding:.55rem}
.stamp[data-category="Feature Update"]{background:#c9baff;color:#151b45}
.stamp[data-category=Maintenance],.flag[data-state=scheduled],.blank svg:first-child{background:#ffc443;color:#151b45}
.stamp[data-category=Achievement],.flag[data-state=sent]{background:#78dcc2;color:#151b45}
.stamp[data-category=Warning],.flag[data-state=failed]{background:#ff8977;color:#151b45}
.flag{background:#dce5f8;color:#151b45;padding:.08rem .6rem;font-size:.78rem;font-weight:750;box-shadow:none}
.blank{justify-items:center;text-align:center;gap:.85rem;padding:2rem 0}
.blank>svg{transform:rotate(-8deg)}
.mailbook dialog{margin:auto;width:min(92vw,34rem);padding:1.3rem;border:2px solid var(--mq-panel-outline);border-radius:1rem;box-shadow:4px 5px var(--mq-shadow);background:var(--learn-surface);color:var(--learn-ink)}
dialog::backdrop{background:#0e183aaa}
@media(max-width:1120px){.filters,.summary{grid-template-columns:repeat(2,minmax(0,1fr))}.entry{grid-template-columns:auto minmax(0,1fr)}.receipt,.entry>.line{grid-column:2}.filters button{justify-self:start}}
</style>
