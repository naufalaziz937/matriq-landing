<script setup>
import { Mail, Globe, Link, CircleHelp } from "lucide-vue-next";
defineProps({ icon: String });
</script>
<template>
  <component
    v-if="['FAQ', 'Email', 'Website', 'Custom Link'].includes(icon)"
    :is="
      { FAQ: CircleHelp, Email: Mail, Website: Globe, 'Custom Link': Link }[
        icon
      ]
    "
    aria-hidden="true"
  />
  <svg
    v-else
    width="25"
    height="25"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="currentColor"
  >
    <g v-if="icon === 'Instagram'">
      <g fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.25" />
      </g>
      <circle cx="17.5" cy="6.7" r="1.25" />
    </g>
    <g v-else-if="icon === 'WhatsApp'">
      <path
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        d="M3 21l1.3-5A9.5 9.5 0 1 1 8 19.8Z"
      />
      <path
        d="M7 7q1-1 2 0l1.2 2.6q.2.4-1 1.6 1.2 2.4 3.9 3.4l1.4-1.5 3 1.4q.4 3-3.2 2.8Q9 16 6.7 10 6 8 7 7"
      />
    </g>
    <path
      v-else-if="icon === 'Telegram'"
      d="M2 11 21 3q1.6-.4 1.2 1.4L19 20q-.3 1.2-1.6.5l-7-5.3 8-8L8 14l-6-1.8q-1-.5 0-1.2"
    />
    <path
      v-else-if="icon === 'TikTok'"
      d="M13 2h3.5q.3 4.4 5 5v3.6q-3-.2-5-1.8V16a6.7 6.7 0 1 1-7-6.8v3.6A3.1 3.1 0 1 0 13 16Z"
    />
    <path
      v-else
      fill-rule="evenodd"
      d="M4 5l5-2 1 2h4l1-2 5 2q3 5 3 13l-6 3-1.5-2 2.5-1.6q-6 2-12 0L8.5 19 7 21l-6-3Q1 10 4 5M7 13a2 2.4 0 1 0 4 0 2 2.4 0 1 0-4 0m6 0a2 2.4 0 1 0 4 0 2 2.4 0 1 0-4 0"
    />
  </svg>
</template>
