<script setup>
definePageMeta({ key: (r) => r.fullPath })
const { api, error, busy } = useCommunity('/showcase')
const handle = useRoute().query.u || '',
  page = ref(0),
  data = ref(),
  stats = computed(() => data.value?.stats)
const result = (v) => (v === 1 ? 'Menang' : v === -1 ? 'Kalah' : 'Seri')
async function load(n = 0) {
  page.value = n
  data.value = await api('history', { handle, page: n })
}
onMounted(() => load())
</script>
<template>
  <div class="mq stack">
    <div class="line between">
      <h1>{{ handle ? 'Kamu dan @' + handle : 'Riwayat pertandingan' }}</h1>
      <div class="line">
        <NuxtLink v-if="handle" to="/history">Semua pertandingan</NuxtLink
        ><NuxtLink to="/friends">Teman</NuxtLink><NuxtLink class="btn primary" to="/play">Main</NuxtLink>
      </div>
    </div>
    <CommunityState
      :busy="busy" :ready="!!data" shape="leaderboard"
      :error="error"
      :empty="data && !data.rows.length ? 'Belum ada hasil pertandingan di halaman ini.' : ''"
      @retry="load(page)"
    />
    <section v-if="stats?.count" class="sheet stack">
      <h2>{{ stats.count }} pertemuan · {{ stats.rate }}% menang</h2>
      <p>
        Kamu menang {{ stats.wins }} kali, @{{ handle }} menang {{ stats.losses }} kali, seri
        {{ stats.draws }} kali.
      </p>
      <p>
        Rata-rata skor {{ stats.average }} vs {{ stats.other }} · Kemenangan beruntun {{ stats.streak }} vs
        {{ stats.rivalStreak }}
      </p>
      <div class="line">
        <strong>Terakhir {{ communityDate(stats.last) }}</strong
        ><span v-for="(o, i) in stats.recent" :key="i">{{ result(o) }}</span>
      </div>
    </section>
    <section v-if="data?.rows.length" class="sheet">
      <article v-for="(m, i) in data.rows" :key="i" class="row stack">
        <div class="line between">
          <h2>{{ result(m.outcome) }} · {{ m.hits }} vs {{ m.rival }}</h2>
          <NuxtLink v-if="m.handle" :to="'/history?u=' + m.handle">@{{ m.handle }}</NuxtLink
          ><span v-else>Pemain privat</span>
        </div>
        <p>{{ m.title }} · {{ communityDate(m.ended) }} · Akurasi {{ m.accuracy }}%</p>
        <div class="line between">
          <details>
            <summary>Detail hasil</summary>
            <p>{{ m.mode }} · {{ m.total }} soal · Peringkat {{ m.place }} vs {{ m.rival_place }}</p>
            <p>ID {{ m.id }}</p>
            <p v-if="m.previous">Rematch dari {{ m.previous }}</p>
          </details>
          <NuxtLink
            v-if="m.friend"
            class="btn primary"
            :to="{ path: '/play', query: { invite: m.handle, previous: m.id } }"
            >Rematch</NuxtLink
          >
        </div>
      </article>
    </section>
    <CommunityPager :page="page" :count="data?.rows.length" @change="load" />
  </div>
</template>
