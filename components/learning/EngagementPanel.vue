<script setup>
import ChallengeMeter from './ChallengeMeter.vue'
import { Trophy, CheckCircle2 } from "lucide-vue-next"
import { useEngagement } from "~/composables/useEngagement"
import MatriqLoader from "~/components/MatriqLoader.vue"
defineProps({ compact: Boolean })
const { scope, data, busy, message, send } = useEngagement()
const fields = {daily:"Target dasar harian (1–28)",weekly:"Target mingguan (1–210)",perAnswer:"XP per soal (1–50)",bonus:"Bonus per target (1–200)",perLevel:"XP per level (1–10.000)"}
const selected = ref(0)
const clock = inject('focusClock')
const goals = computed(()=>[
  ["Hari ini",data.value.today,data.value.dailyGoal],["Minggu ini",data.value.weekly,data.value.weeklyGoal]
])
function updateBadges(action,rows){
  return send('bulk_badges',{active:action==='active',selected:rows.map(({id,version})=>({id,version}))})
}
</script>
<template>
  <section v-if="data?.enabled !== false" class="learning-card engagement my-4 min-w-0 text-sm">
    <NuxtLink v-if="scope==='user'&&clock?.data" class="font-bold text-blue-800 underline" to="/tools?tab=focus">Fokus hari ini · {{clock.data.sessions}} dari {{clock.prefs.goal}} sesi · {{clock.data.today/60000}} menit</NuxtLink>
    <div v-if="busy" class="flex justify-center" role="status" aria-label="Memperbarui tantangan"><MatriqLoader /></div>
    <p v-if="message" role="status">{{ message }} <button v-if="!data" @click="send()">Coba lagi</button></p>
    <template v-if="data && scope==='user'">
      <header class="flex flex-wrap items-center gap-2">
        <Trophy class="text-amber-600" /><h2 class="mr-auto text-lg font-black">Tantangan belajar</h2>
        <NuxtLink v-if="compact" to="/achievements" class="font-bold text-blue-800">Lihat pencapaian →</NuxtLink>
        <b>Level {{ data.level }} · {{ data.xp }} XP</b>
      </header>
      <div class="mt-5 grid gap-3" :class="{'sm:grid-cols-2':!compact}">
        <div v-for="[title,n,target] in goals" :key="title">
          <div class="flex flex-wrap items-center gap-2"><b class="mr-auto">{{ title }}</b><CheckCircle2 v-if="n>=target" class="text-green-700" :size="18" />{{ n }} / {{ target }} soal benar</div>
          <ChallengeMeter :label="title" :value="n" :max="target"/>
        </div>
      </div>
      <p v-if="data.focus"><NuxtLink class="font-bold text-blue-800" :to="{path:'/practice/learn',query:{mode:'adaptive',subject:data.focus.subject,topic:data.focus.topic,count:5}}">Latih lagi {{ data.focus.topic }} →</NuxtLink> · {{ data.personal }} soal benar hari ini</p>
      <NuxtLink v-else class="font-bold text-blue-800" to="/practice">Mulai latihan →</NuxtLink>
      <template v-if="!compact">
        <p class="my-3">Kamu belajar {{ data.days }} hari minggu ini. {{ data.mastered }} dari {{ data.total }} soal sudah kamu jawab benar dalam tiga pengulangan atau lebih.</p>
        <p>{{ data.step-data.xp%data.step }} XP lagi ke level berikutnya. Setiap target memberi {{ data.bonus }} XP. Maksimal 30 soal berbeda per hari dihitung setelah sesi selesai. Mode Endless tidak dihitung.</p>
        <label class="mt-2 block">Zona waktu · bisa diubah seminggu sekali
          <select v-app-select :value="data.zone" :disabled="busy" @change="send('zone',{zone:$event.target.value})">
            <option value="Asia/Jakarta">WIB</option><option value="Asia/Makassar">WITA</option><option value="Asia/Jayapura">WIT</option>
          </select>
        </label>
      </template>
    </template>
    <template v-else-if="data && scope==='tutor'">
      <h2 class="font-black">Aktivitas di soalmu · 7 hari terakhir</h2>
      <p>{{ data.students }} siswa · {{ data.answers }} jawaban <span v-if="data.completed!=null">· {{ data.completed }} siswa mencapai target harian</span></p>
      <p v-if="data.weak">Paling sering salah di {{ data.weak }}.</p>
    </template>
    <template v-else-if="data && scope==='admin'">
      <h2 class="text-lg font-black">Tantangan dan XP</h2>
      <fieldset :disabled="busy">
        <label><input type="checkbox" v-model="data.settings.enabled" /> Aktifkan tantangan dan XP</label>
        <label><input type="checkbox" v-model="data.settings.friends" /> Izinkan belajar bersama teman</label>
        <div class="grid gap-2 sm:grid-cols-2">
          <label v-for="(label,k) in fields" :key="k">{{ label }}<input type="number" v-model.number="data.settings[k]" /></label>
        </div>
        <p>Target harian bergilir dari angka dasar hingga dua soal tambahan.</p>
        <button type="button" class="learning-action" @click="send('rules',{settings:data.settings})">Simpan aturan</button>
        <template v-if="data.badges?.length">
          <BulkLocal resource="pencapaian" :rows="data.badges" :apply="updateBadges" :actions="['active','draft','export']" :disabled="busy"/>
          <label>Pencapaian<select v-app-select v-model="selected"><option v-for="(item,i) in data.badges" :key="item.id" :value="i">{{ item.name }}</option></select></label>
          <div v-for="badge in [data.badges[selected]]" :key="badge.id">
            <p>{{ badge.detail }}</p>
            <label>Nama<input v-model.trim="badge.name" /></label>
            <label>XP untuk perolehan baru<input type="number" v-model.number="badge.xp" /></label>
            <label><input type="checkbox" v-model="badge.active" /> Tampilkan pencapaian</label>
            <button type="button" class="learning-action" @click="send('badge',badge)">Simpan pencapaian</button>
          </div>
        </template>
      </fieldset>
    </template>
  </section>
</template>
<style scoped>

.engagement label{display:block;margin:8px 0;font-weight:700}
.engagement :is(input:not([type=checkbox]),select){display:block;width:100%;min-width:0;max-width:100%;border:2px solid #172b51;border-radius:10px;padding:8px;background:white}
.engagement fieldset,.engagement label{min-width:0}
</style>
