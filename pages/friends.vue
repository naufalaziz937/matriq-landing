<script setup>
const { api, busy, error, notice, copy } = useCommunity('/showcase')
const tabs = {
  friends: 'Teman',
  incoming: 'Masuk',
  outgoing: 'Terkirim',
  search: 'Cari',
  blocked: 'Diblokir',
}
const route = useRoute()
const filter = ref(route.query.tab === 'search' ? 'search' : 'friends'),
  handle = ref(''),
  rows = ref([]),
  page = ref(0),
  open = ref(false),
  me = ref()
let timer,
  version = 0
const paging = ref(false)
async function load(n = 0) {
  paging.value = n !== page.value
  const id = ++version
  if (filter.value === 'search') {
    error.value = handle.value && !/^@?[a-zA-Z0-9._]{0,24}$/.test(handle.value)
      ? 'Gunakan huruf, angka, titik atau garis bawah tanpa spasi.' : ''
  }
  if (filter.value === 'search' && (error.value || handle.value.replace(/^@/, '').length < 2)) {
    page.value = 0
    rows.value = []
    paging.value = false
    return
  }
  const data = await api(filter.value === 'search' ? 'search' : 'friends', {
    handle: handle.value,
    filter: filter.value,
    page: n,
  })
  if (data && version === id) {
    page.value = n
    rows.value = data.rows
    open.value = data.open
  }
}
function tab(k) {
  filter.value = k
  rows.value = []
  notice.value = ''
  load()
}
watch(() => route.query.tab, value => tab(value === 'search' ? 'search' : 'friends'))
watch(handle, () => {
  clearTimeout(timer)
  version++
  timer = setTimeout(() => load(), 350)
})
onBeforeUnmount(() => clearTimeout(timer))
onMounted(async () => {
  me.value = await api('own')
  open.value = !!me.value?.listed
  await load()
})
async function change(op, p) {
  if (
    ['private', 'block'].includes(op) &&
    !confirm(
      op === 'block'
        ? 'Blokir akun ini dan putuskan pertemanan?'
        : 'Nonaktifkan kode, batalkan permintaan dan keluar dari grup belajar?',
    )
  )
    return
  if (await api(op, { code: p?.code, compact: true }, '/user/social')) {
    notice.value = op === 'request' ? 'Permintaan dikirim.' : 'Perubahan disimpan.'
    await load(page.value)
  }
}
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>Teman</h1>
      <NuxtLink to="/profile#matches">Riwayat pertandingan</NuxtLink>
    </div>
    <section v-if="me" class="line between sheet">
      <div>
        <NuxtLink to="/profile">@{{ me.handle }}</NuxtLink>
        <p class="muted">
          {{
            open
              ? 'Profil dapat ditemukan lewat username.'
              : 'Aktifkan pencarian untuk menerima dan mengirim permintaan.'
          }}
        </p>
      </div>
      <div class="line">
        <button v-if="open" @click="copy('/profile?u=' + me.handle)">Salin profil</button
        ><button :disabled="busy" @click="change(open ? 'private' : 'public')">
          {{ open ? 'Nonaktifkan pencarian' : 'Aktifkan pencarian' }}
        </button>
      </div>
    </section>
    <nav class="tabs">
      <button v-for="(label, k) in tabs" :key="k" :aria-pressed="filter === k" @click="tab(k)">
        {{ label }}
      </button>
    </nav>
    <label v-if="filter === 'search'" class="field"
      >Username<input
        v-model="handle"
        type="search"
        placeholder="Ketik minimal dua karakter"
        maxlength="25"
    /></label>
    <CommunityState
      :busy="busy" :ready="!!rows.length" :paging="paging"
      :error="error"
      :notice="notice"
      :empty="rows.length ? '' : filter === 'search' ? 'Belum ada hasil.' : 'Belum ada akun di daftar ini.'"
      @retry="load(page)"
    />
    <div v-if="rows.length" class="sheet">
      <article v-for="p in rows" :key="p.code" class="line between row">
        <div>
          <strong v-if="p.status === 'blocked'">@{{ p.handle }}</strong
          ><NuxtLink v-else :to="'/profile?u=' + p.handle">@{{ p.handle }}</NuxtLink>
          <p v-if="p.activity">{{ p.activity.source }} · {{ communityDate(p.activity.at) }}</p>
          <p v-if="p.achievement">{{ p.achievement }}</p>
        </div>
        <div class="line" v-if="open">
          <template v-if="p.status === 'friends'"
            ><NuxtLink :to="'/profile?opponent=' + p.handle + '#matches'">Head-to-head</NuxtLink
            ><NuxtLink class="btn primary" :to="'/play?invite=' + p.handle">Ajak tanding</NuxtLink></template
          >
          <button v-if="!p.status" :disabled="busy" @click="change('request', p)">Tambah teman</button>
          <button
            v-if="p.status === 'pending' && !p.outgoing"
            class="primary"
            :disabled="busy"
            @click="change('accept', p)"
          >
            Terima
          </button>
          <button v-if="p.status" :disabled="busy" @click="change('remove', p)">
            {{
              p.status === 'blocked'
                ? 'Buka blokir'
                : p.status === 'friends'
                  ? 'Hapus teman'
                  : p.outgoing
                    ? 'Batalkan'
                    : 'Tolak'
            }}
          </button>
          <button v-if="p.status !== 'blocked'" class="danger" :disabled="busy" @click="change('block', p)">
            Blokir
          </button>
        </div>
      </article>
    </div>
    <CommunityPager :page="page" :count="rows.length" @change="load" />
  </div>
</template>
