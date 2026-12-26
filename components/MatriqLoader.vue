<script setup>
defineProps({
  size: { type: String, default: 'medium', validator: value => ['small','medium','large'].includes(value) },
  label: { type: String, default: 'Sedang memuat' },
});
</script>

<template>
  <span role="status" class="matriq-loader" :class="'matriq-loader--' + size">
    <span class="sr-only">{{ label }}</span>
    <span v-for="dot in 3" :key="dot" class="matriq-loader__dot" aria-hidden="true" />
  </span>
</template>

<style scoped>
.matriq-loader {
  --dot-size: .55rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .28rem;
  min-height: calc(var(--dot-size) + .35rem);
  vertical-align: middle;
}
.matriq-loader--small { --dot-size: .35rem; gap: .18rem; }
.matriq-loader--large { --dot-size: .75rem; gap: .38rem; }
.matriq-loader--medium, .matriq-loader--large {
  display: flex;
  width: 100%;
  min-height: 6rem;
  margin-inline: auto;
}
.matriq-loader--large { min-height: min(100%,28rem); }
:global(.learning-page > .learning-card[role=status] > .matriq-loader) { min-height: min(52dvh,28rem); }
.matriq-loader__dot {
  width: var(--dot-size);
  height: var(--dot-size);
  border-radius: 50%;
  background: #60a5fa;
  animation: matriq-bounce 1s ease-in-out infinite;
}
.matriq-loader__dot:nth-of-type(3) { background: #facc15; animation-delay: .12s; }
.matriq-loader__dot:nth-of-type(4) { background: #fb923c; animation-delay: .24s; }
@keyframes matriq-bounce {
  0%, 60%, 100% { transform: translateY(0) scale(.94); opacity: .75; }
  30% { transform: translateY(-.23rem) scale(1.08); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .matriq-loader__dot { animation: none; }
}
</style>
