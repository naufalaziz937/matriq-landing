<script setup>
const { api, busy, error, notice } = useCommunity('/admin/broadcasts')
const rows = ref([]),
  page = ref(0),
  form = ref()
async function load(n = 0) {
  const d = await api('list', { page: n })
  if (d) {
    rows.value = d
    page.value = n
  }
}
function saved(message){
 form.value=null
 notice.value=message
 load()
}
const refresh=()=>load()
onMounted(()=>{refresh();window.addEventListener('mq-broadcast',refresh)})
onBeforeUnmount(()=>window.removeEventListener('mq-broadcast',refresh))
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Kirim notifikasi</h1>
      <button v-if="!form" class="primary" @click="form={}">Tulis pesan</button>
    </div>
    <CommunityState :ready="!!rows.length || !!form" :busy="busy" :error="error" :notice="notice" @retry="load(page)" />
    <NotificationComposer v-if="form" :row="form.id?form:undefined" @close="form=null" @saved="saved"/>
    <section v-else class="sheet">
      <div class="line between">
        <h2>Pesan dan statistik</h2>
        <button @click="load(page)">Perbarui</button>
      </div>
      <p v-if="!busy && !rows.length">Belum ada pesan.</p>
      <article v-for="n in rows" :key="n.id" class="line between row">
        <div>
          <strong>{{ n.title }}</strong>
          <p>
            {{
              n.sent
                ? 'Terkirim ' + communityDate(n.sent)
                : n.scheduled
                  ? 'Terjadwal ' + communityDate(n.scheduled)
                  : 'Draft'
            }}
          </p>
          <small>{{ n.delivered }} terkirim · {{ n.reads }} dibaca</small>
        </div>
        <button v-if="n.mine && !n.sent" @click="form=n">Edit</button>
      </article>
      <CommunityPager :page="page" :count="rows.length" @change="load" />
    </section>
  </div>
</template>
