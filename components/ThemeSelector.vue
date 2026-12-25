<script setup lang="ts">
import { Sun, Moon, Monitor } from 'lucide-vue-next'
const { $themeChoice: theme } = useNuxtApp()
const choices = [['light','Terang',Sun],['dark','Gelap',Moon],['system','Sistem',Monitor]] as const
</script>
<template>
  <div class="theme-pick" role="group" aria-label="Tema tampilan">
    <button v-for="[value,label,icon] in choices" :key="value" type="button"
      :aria-pressed="theme.mode === value" @click="theme.choose(value)">
      <component :is="icon" :size="16" aria-hidden="true"/>{{ label }}
    </button>
  </div>
</template>
