<script setup>
import { profileLabels } from '~/utils/showcase'
import { GraduationCap, BookOpen, Target, Flame, Zap, Trophy, Award, Medal, Pencil, Check, Activity, Swords, Users } from 'lucide-vue-next'
const icons = {campus:GraduationCap,program:BookOpen,target:Target,streak:Flame,xp:Zap,level:Trophy,badges:Award,achievements:Medal,practice:Pencil,quiz:Check,activity:Activity,matches:Swords,friends:Users}
const props = defineProps({ data: Object, history:Boolean })
const values = computed(() => props.data.values)
const groups = [
  {name:'Pencapaian',keys:['badges','achievements'],icon:Award},
  {name:'Statistik',keys:['quiz','practice','activity'],icon:Activity},
  {name:'Pertandingan',keys:['matches'],icon:Swords},
  {name:'PTN impian',keys:['campus','program','target'],icon:GraduationCap}
]
const route=useRoute()
const requested=ref(route.hash==='#matches'?'Pertandingan':'')
const tabs=computed(()=>groups.filter(g=>props.data.mine || g.keys.some(k=>Object.hasOwn(values.value,k))))
const active=computed(()=>tabs.value.find(g=>g.name===requested.value) || tabs.value[0])
const highlights=computed(()=>props.data.order.filter(k=>['friends','streak','xp','level'].includes(k)&&values.value[k]!=null))
const sections=computed(()=>props.data.order.filter(k=>active.value?.keys.includes(k)&&!(props.history&&k==='matches')&&values.value[k]!=null&&(!Array.isArray(values.value[k])||values.value[k].length)))
</script>
<template>
  <article class="portrait overflow-hidden rounded-2xl bg-white">
    <div data-reveal="fade" class="cover relative h-28 overflow-hidden sm:h-40">
      <img v-if="values.cover" :src="values.cover" alt="" class="h-full w-full object-cover" />
      <img
        v-else
        src="/mascot/belajar.svg"
        alt=""
        class="absolute bottom-0 right-4 h-[94%] max-w-[55%] object-contain sm:right-12"
      />
    </div>
    <div class="relative -mt-12 px-5 pb-7 sm:px-10">
      <MatriqAvatar class="portrait-photo" :src="values.photo" :name="values.name || data.handle" :size="96"/>
      <div class="line between mt-4">
        <div>
          <h1 :class="{handle:!values.name && data.handle.length>14}">{{ values.name || '@' + data.handle }}</h1>
          <p v-if="values.name" class="muted">@{{ data.handle }}</p>
        </div>
        <slot />
      </div>
      <p v-if="values.bio" class="mt-4 max-w-xl whitespace-pre-line">{{ values.bio }}</p>
      <ul v-if="highlights.length" class="highlights">
        <li v-for="key in highlights" :key="key">
          <component :is="icons[key]" :size="19" aria-hidden="true"/>
          <strong>{{values[key]}}</strong><span>{{profileLabels[key]}}</span>
        </li>
      </ul>
      <nav v-if="tabs.length" aria-label="Bagian profil" class="tabs sections">
        <button v-for="t in tabs" :key="t.name" type="button" :aria-pressed="active===t" @click="requested=t.name">
          <component :is="t.icon" :size="17" aria-hidden="true"/>{{t.name}}
        </button>
      </nav>
      <p v-if="active&&!sections.length&&!(history&&active.name==='Pertandingan')" class="muted mt-5">Belum ada {{ active.name.toLowerCase() }} yang ditampilkan.</p>
      <dl v-if="sections.length" class="grid grid-cols-1">
        <div
          v-for="key in sections"
          :key="key"
          :data-stat="key" class="stat" data-reveal="rise"
          :class="{ 'col-span-full': ['matches', 'activity', 'badges', 'achievements', 'practice','program','campus'].includes(key) }"
        >
          <dt><component :is="icons[key]" :size="18"/><span class="muted">{{ profileLabels[key] }}</span></dt>
          <dd class="mt-1 font-bold">
            <CampusChoices v-if="key === 'campus' && data.mine && data.choices?.length" :items="data.choices"/>
            <span v-else-if="key === 'campus'" class="inline-flex items-center gap-2"><CampusLogo :src="data.campus_logo"/>{{ values.campus }}</span>
            <template v-else-if="key === 'practice'"
              >{{ values.practice.count }} sesi
              <template v-if="values.practice.count"
                >· {{ values.practice.accuracy }}% akurat · Terkuat {{ values.practice.best }}</template
              ></template
            >
            <template v-else-if="key === 'matches'"
              >{{ values.matches.count }} kali · {{ values.matches.wins }} menang · {{ values.matches.count ? Math.round(1000 * values.matches.wins / values.matches.count) / 10 : 0 }}% kemenangan</template
            >
            <ul v-else-if="key === 'activity'">
              <li v-for="a in values.activity" class="line between py-1">
                {{ a.source }} <small>{{ communityDate(a.at_time) }}</small>
              </li>
            </ul>
            <ul v-else-if="Array.isArray(values[key])" class="line">
              <li v-for="a in values[key]" class="award rounded-lg px-3 py-2">
                {{ a.name }} <small v-if="key === 'achievements'">{{ communityDate(a.date) }}</small>
              </li>
            </ul>
            <template v-else>{{ values[key] }}</template>
          </dd>
        </div>
      </dl>
      <slot v-if="active?.name==='Pertandingan'" name="matches"/>
    </div>
  </article>
</template>
<style scoped>
.mq h1.handle {font-size:clamp(1rem,4.6vw,1.5rem)}
.portrait{border:2px solid #151b45;box-shadow:4px 5px #151b45}
.cover{background-color:#285bff;background-image:radial-gradient(#ffffff38 1.4px,transparent 1.6px);background-size:12px 12px;border-bottom:2px solid #151b45}
.portrait-photo{box-shadow:0 0 0 4px var(--learn-surface),3px 6px 0 3px #151b45}
.highlights{display:flex;flex-wrap:wrap;gap:1rem 2rem;margin:1.4rem 0;padding-block:1rem;border-block:1px solid var(--learn-border)}
.highlights li{display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:.45rem}
.highlights strong{font-size:1.25rem;line-height:1.25;font-weight:900}
.highlights span{grid-column:1/-1;font-size:.83rem;color:var(--learn-muted);font-weight:700}
.highlights svg{color:#285bff}
.highlights li:nth-child(2) svg{color:#d25b12}
.highlights li:nth-child(3) svg{color:#008066}
.portrait .sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:.4rem;margin-top:1.25rem;border:0;overflow:visible}
.portrait .sections button{border:1px solid var(--learn-border);border-radius:.8rem!important;padding:.4rem;font-size:.85rem;white-space:normal}
.portrait .sections button[aria-pressed=true]{border:2px solid #151b45;box-shadow:2px 2px #151b45}
@media(max-width:640px){.portrait .sections{grid-template-columns:repeat(2,minmax(0,1fr))}.highlights{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}.portrait .sections button{font-size:.8rem}}
@media(max-width:380px){.sections button svg{display:none}}
.stat{min-width:0;padding:1.1rem .5rem;border-bottom:1px solid var(--learn-border)}
.stat dt{display:flex;align-items:center;gap:.45rem;font-weight:700}
.stat dt svg{flex:none;color:#285bff}
.stat:nth-child(3n+2) svg{color:#bd5800}
.stat:nth-child(3n) svg{color:#087661}
.stat dd{font-size:1.08rem}
.stat:not(.col-span-full) dd{font-size:1.5rem;font-weight:900}
.stat[data-stat=activity] li{border-left:3px solid #78dcc2;padding-left:.85rem;font-size:.95rem}
.award{background:#ffc443;border:2px solid #151b45;color:#151b45;box-shadow:2px 2px #151b45}
.award small{display:block;color:#151b45}
:global(html[data-theme=dark]) .stat dt svg{color:#78dcc2}
</style>
