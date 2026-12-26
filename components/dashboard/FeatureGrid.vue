<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 select-none" data-purpose="features-grid">
    <!-- Card 1: Latihan Soal (Pastel Blue) -->
    <div
      data-feature="practice"
      v-if="settings.users.practice_enabled !== false" @click="$emit('select-feature', 'latihan-soal')"
      class="bg-[#EFF6FF] border border-blue-100 rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:border-blue-300 transition-all duration-200 group cursor-pointer card-hover-lift"
    >
      <div>
        <div class="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <Layers class="w-5 h-5 stroke-current" />
        </div>
        <h3 class="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">Latihan Soal</h3>
        <p class="text-xs text-slate-500 font-medium mt-1 leading-relaxed max-w-[190px]">
          Pilih materi dan tingkat kesulitan latihan.
        </p>
      </div>

      <div class="flex items-center justify-between mt-5 pt-1">
        <button
          aria-label="Latihan Soal"
          class="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-blue-700 transition-all"
        >
          <ArrowRight class="w-4 h-4 stroke-[2.5]" />
        </button>

        <!-- Mascot Studying with Idea Bulb -->
        <div class="w-36 h-30 -mr-2 -mb-2 transform group-hover:translate-x-1 transition-transform">
          <img src="/mascot/utbk.svg" 
               alt="Mascot UTBK" 
               class="w-full h-full object-contain object-bottom hover:scale-105 transition-transform duration-300 select-none cursor-pointer"
               draggable="false"
          >
        </div>
      </div>
    </div>

    <!-- Card 2: Tryout (Pastel Amber/Yellow) -->
    <div
      data-feature="tryout_recap"
      v-if="settings.users.tryout_recap_enabled !== false" @click="$emit('select-feature', 'tryout')"
      class="bg-[#FEF9EE] border border-amber-100 rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:border-amber-300 transition-all duration-200 group cursor-pointer card-hover-lift"
    >
      <div>
        <div class="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <BarChart3 class="w-5 h-5 stroke-current" />
        </div>
        <h3 class="text-lg font-bold text-slate-900 group-hover:text-amber-600 transition-colors">Rekap Tryout</h3>
        <p class="text-xs text-slate-500 font-medium mt-1 leading-relaxed max-w-[190px]">
          Pantau hasil tryout dari platform lain.
        </p>
      </div>

      <div class="flex items-center justify-between mt-5 pt-1">
        <button
          aria-label="Rekap Tryout"
          class="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-amber-600 transition-all"
        >
          <ArrowRight class="w-4 h-4 stroke-[2.5]" />
        </button>

        <!-- Mascot with UTBK paper -->
        <div class="w-36 h-30 -mr-2 -mb-2 transform group-hover:translate-x-1 transition-transform">
          <img src="/mascot/tryout.svg" 
               alt="Mascot Tryout" 
               class="w-full h-full object-contain object-bottom hover:scale-105 transition-transform duration-300 select-none cursor-pointer"
               draggable="false"
          >
        </div>
      </div>
    </div>

    <NuxtLink
      data-feature="achievements"
      v-if="settings.users.achievements_enabled !== false" to="/achievements"
      class="group flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/80 bg-[#F0FDF4]/60 p-5 transition-all duration-200 hover:border-blue-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 card-hover-lift"
    >
      <div>
        <div class="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 motion-safe:transition-transform motion-safe:group-hover:scale-110">
          <Trophy class="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 class="text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600">Achievement</h3>
        <p class="mt-1 max-w-[190px] text-xs font-medium leading-relaxed text-slate-500">
          Lihat lencana dan pencapaian belajarmu.
        </p>
      </div>

      <div class="mt-5 flex items-center justify-between pt-1">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-md transition-colors group-hover:bg-blue-700" aria-hidden="true">
          <ArrowRight class="h-4 w-4 stroke-[2.5]" />
        </span>
        <div class="-mb-2 -mr-2 w-36 h-30 motion-safe:transition-transform motion-safe:group-hover:translate-x-1">
          <img src="/mascot/senang.svg" alt="" class="h-full w-full object-contain object-bottom " draggable="false">
        </div>
      </div>
    </NuxtLink>

    <!-- Card 4: Roadmap Belajar (Pastel Peach/Coral) -->
    <div
      data-feature="roadmap"
      v-if="settings.users.roadmap_enabled !== false" @click="$emit('select-feature', 'roadmap-belajar')"
      class="bg-[#FFF7ED] border border-orange-100 rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between hover:shadow-md hover:border-orange-300 transition-all duration-200 group cursor-pointer card-hover-lift"
    >
      <div>
        <div class="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
          <TrendingUp class="w-5 h-5 stroke-current" />
        </div>
        <h3 class="text-lg font-bold text-slate-900 group-hover:text-orange-600 transition-colors">Roadmap Belajar</h3>
        <p class="text-xs text-slate-500 font-medium mt-1 leading-relaxed max-w-[190px]">
          Ikuti perjalanan belajarmu hingga hari H.
        </p>
      </div>

      <div class="flex items-center justify-between mt-5 pt-1">
        <button
          aria-label="Roadmap Belajar"
          class="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-orange-600 transition-all"
        >
          <ArrowRight class="w-4 h-4 stroke-[2.5]" />
        </button>

        <!-- Mascot with Flag on Mountain Peak -->
        <div class="w-36 h-30 -mr-2 -mb-2 transform group-hover:translate-x-1 transition-transform">
          <img src="/mascot/ptn.svg" 
               alt="Mascot PTN" 
               class="w-full h-full object-contain object-bottom hover:scale-105 transition-transform duration-300 select-none cursor-pointer"
               draggable="false"
          >
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSupportSettingsStore } from '~/stores/api/supportSettings';
const settings = useSupportSettingsStore();
import { Layers, BarChart3, TrendingUp, ArrowRight, Trophy } from 'lucide-vue-next';

defineEmits<{
  (e: 'select-feature', featureId: string): void;
}>();
</script>
