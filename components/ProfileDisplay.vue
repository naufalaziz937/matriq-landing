<script setup>
import { profileLabels } from '~/utils/showcase'
const props = defineProps({ data: Object })
const values = computed(() => props.data.values)
const sections = computed(() =>
  props.data.order.filter(
    (k) =>
      !['name', 'photo', 'cover', 'bio'].includes(k) &&
      values.value[k] != null &&
      (!Array.isArray(values.value[k]) || values.value[k].length),
  ),
)
</script>
<template>
  <article class="overflow-hidden rounded-2xl border border-blue-100 bg-white">
    <div data-reveal="fade" class="relative h-32 overflow-hidden bg-[#dbeafe] sm:h-48">
      <img v-if="values.cover" :src="values.cover" alt="" class="h-full w-full object-cover" />
      <img
        v-else
        src="/mascot/belajar.svg"
        alt=""
        class="absolute bottom-0 right-4 h-[94%] max-w-[55%] object-contain sm:right-12"
      />
    </div>
    <div class="relative -mt-12 px-5 pb-7 sm:px-10">
      <img
        v-if="values.photo"
        :src="values.photo"
        alt="Foto profil"
        class="size-24 rounded-full border-4 border-white bg-white object-cover"
      />
      <span
        v-else
        class="grid size-24 place-items-center rounded-full border-4 border-white bg-[#ffda55] text-4xl font-extrabold"
        >{{ (values.name || data.handle)?.[0]?.toUpperCase() }}</span
      >
      <div class="line between mt-4">
        <div>
          <h1 :class="{handle:!values.name && data.handle.length>14}">{{ values.name || '@' + data.handle }}</h1>
          <p v-if="values.name" class="muted">@{{ data.handle }}</p>
        </div>
        <slot />
      </div>
      <p v-if="values.bio" class="mt-4 max-w-xl whitespace-pre-line">{{ values.bio }}</p>
      <dl v-if="sections.length" class="mt-7 grid grid-cols-2 gap-x-4 sm:gap-x-10">
        <div
          v-for="key in sections"
          :key="key"
          class="border-t py-4" data-reveal="rise"
          :class="{ 'col-span-2': ['matches', 'activity', 'badges', 'achievements', 'practice'].includes(key) }"
        >
          <dt class="muted">{{ profileLabels[key] }}</dt>
          <dd class="mt-1 font-bold">
            <template v-if="key === 'practice'"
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
              <li v-for="a in values[key]" class="rounded-lg bg-amber-100 px-3 py-2">
                {{ a.name }} <small v-if="key === 'achievements'">{{ communityDate(a.date) }}</small>
              </li>
            </ul>
            <template v-else>{{ values[key] }}</template>
          </dd>
        </div>
      </dl>
    </div>
  </article>
</template>
<style scoped>
.mq h1.handle {font-size:clamp(1rem,4.6vw,1.5rem)}
</style>
