<script setup>
import { useNotificationsStore } from '~/stores/api/notifications'
import { Bell, BookOpen, Trophy, Info } from 'lucide-vue-next'
const icons = { Bell, BookOpen, Trophy, Info }
const store = useNotificationsStore(),
  { api, busy, error, notice } = useCommunity('/inbox')
const filter = ref(''),
  unread = ref(false),
  muted = ref([]),
  rows = ref([]),
  page = ref(0)
const paging = ref(false)
async function load(n = 0, op = 'list', args = {}) {
  paging.value = n !== page.value
  const data = await api(op, { page: n, filter: filter.value, unread: unread.value, ...args })
  if (data) {
    rows.value = data.rows
    page.value = n
    if (op === 'preferences' || !loaded) {
      muted.value = data.muted
      loaded = true
    }
    if (op !== 'list') {
      notice.value = 'Perubahan disimpan.'
      await store.fetchNotifications()
    }
  }
}
let loaded = false
async function markAll() {
  await store.markAllAsRead()
  if (store.error) error.value = store.error
  else await load()
}
async function follow(item) {
  if (!item.is_read) await store.markAsRead(item.notification_id)
  if (/^\/(?![/\\])/.test(item.action_url)) await navigateTo(item.action_url)
}
onMounted(() => load())
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Notifikasi</h1>
      <button :disabled="busy || !store.unreadCount" @click="markAll">Tandai semua dibaca</button>
    </div>
    <details class="sheet">
      <summary>Preferensi</summary>
      <p class="my-4">Pilih kategori yang ingin dibisukan.</p>
      <div class="fields">
        <label v-for="c in communityCategories" :key="c"
          ><MatriqSwitch :checked="muted.includes(c)" @change="muted=muted.includes(c)?muted.filter(x=>x!==c):[...muted,c]" /> {{ c }}</label
        >
      </div>
      <button class="primary mt-4" :disabled="busy" @click="load(0, 'preferences', { muted })">
        Simpan preferensi
      </button>
    </details>
    <div class="line">
      <select v-app-select v-model="filter" aria-label="Kategori" class="!w-auto" @change="load()">
        <option value="">Semua kategori</option>
        <option v-for="c in communityCategories">{{ c }}</option>
      </select>
      <label><MatriqSwitch v-model="unread" @change="load()" /> Belum dibaca</label>
    </div>
    <CommunityState
      :busy="busy" :ready="!!rows.length" :paging="paging"
      :error="error"
      :notice="notice"
      :empty="rows.length ? '' : 'Tidak ada notifikasi untuk pilihan ini.'"
      @retry="load()"
    />
    <section v-if="rows.length" class="sheet">
      <article v-for="n in rows" :key="n.notification_id" class="row stack">
        <div class="line">
          <MatriqAvatar v-if="n.author_photo" :src="n.author_photo" :size="36"/><component v-else :is="icons[n.icon] || Bell" :size="20" /><strong v-if="!n.is_read" class="text-blue-800"
            >Baru</strong
          ><small>{{ n.category }} · {{ n.priority }} · {{ communityDate(n.created_at) }}</small>
        </div>
        <h2>{{ n.title }}</h2>
        <p class="whitespace-pre-wrap">{{ n.message }}</p>
        <div class="line">
          <button v-if="n.action_url" class="primary" @click="follow(n)">Buka</button>
          <button :disabled="busy" @click="load(page, 'toggle', { id: n.notification_id, read: !n.is_read })">
            {{ n.is_read ? 'Tandai belum dibaca' : 'Tandai dibaca' }}
          </button>
        </div>
      </article>
    </section>
    <CommunityPager :page="page" :count="rows.length" @change="load" />
  </div>
</template>
