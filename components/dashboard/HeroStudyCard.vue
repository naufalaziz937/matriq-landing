<template>
  <div
    class="relative overflow-hidden rounded-xl border-2 border-[#142c51] bg-blue-800 p-5 text-white shadow-[0_4px_0_#142c51] sm:p-7"
    data-purpose="study-target-card"
  >

    <div class="relative z-10 flex items-center justify-between gap-3 sm:gap-5">
      <div class="min-w-0 max-w-md flex-1">
        <span class="text-blue-100 text-sm font-medium tracking-wide"
          >Target hari ini</span
        >
        <h2
          class="mt-1 text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl"
        >
          {{ targetCount ? completedCount + " dari " + targetCount + " soal" : "Target belum tersedia" }}
        </h2>

        <!-- Progress bar and percentage -->
        <div v-if="targetCount" class="mt-3 mb-2">
          <div
            class="flex items-center justify-between text-xs font-semibold text-blue-100 mb-1.5"
          >
            <span>{{ Math.max(0, targetCount - completedCount) }} soal tersisa</span>
            <span class="font-bold text-white">{{ percentage }}% selesai</span>
          </div>
          <div class="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
            <div
              class="bg-amber-400 h-full rounded-full transition-all duration-700 ease-out"
              :style="{ width: `${percentage}%` }"
            ></div>
          </div>
        </div>

        <p
          class="text-blue-100 text-xs sm:text-sm font-normal mt-2 leading-relaxed opacity-95"
        >
          <CampusLogo v-if="campusLogo" :src="campusLogo" :size="30" class="mr-1" /> {{ subtext }}
        </p>

        <!-- CTA Button -->
        <div class="mt-5 flex flex-wrap gap-2">
          <button
            @click="$emit('start-practice')"
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-slate-900 bg-amber-300 px-3 text-sm font-bold text-slate-900 shadow-[0_2px_0_#142c51] hover:bg-amber-200"
          >
            <span>Mulai latihan</span>
            <ArrowRight class="w-4 h-4 stroke-[2.5]" />
          </button>
          <NuxtLink to="/quiz" class="inline-flex min-h-11 items-center rounded-lg border-2 border-white px-3 text-sm font-bold text-white hover:bg-blue-900">Quiz Kilat</NuxtLink>
        </div>
      </div>

      <!-- Mascot: slide.svg -->
      <div
        class="relative -mb-6 -mr-6 hidden h-24 w-24 shrink-0 self-end min-[380px]:block sm:h-40 sm:w-40 md:-mb-7 md:-mr-8 md:h-52 md:w-52"
      >
        <img
          src="/mascot/slide.svg"
          alt="MatrIQ Mascot"
          class="w-full h-full object-contain object-bottom motion-safe:hover:scale-105 motion-safe:transition-transform duration-300 select-none drop-shadow-sm"
          draggable="false"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ArrowRight } from "lucide-vue-next";

const props = withDefaults(
  defineProps<{
    completedCount?: number;
    targetCount?: number;
    subtext?: string;
    campusLogo?: string;
  }>(),
  {
    completedCount: 0,
    targetCount: 0,
    subtext: "",
  },
);

defineEmits<{
  (e: "start-practice"): void;
}>();

const percentage = computed(() => {
  if (!props.targetCount) return 0;
  return Math.min(
    100,
    Math.round((props.completedCount / props.targetCount) * 100),
  );
});
</script>
