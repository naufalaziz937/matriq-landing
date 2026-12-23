<script setup>
const props = defineProps({ text: String });
const parts = computed(() => props.text.split(/(\*\*[^*\n]+\*\*|_[^_\n]+_)/g));
</script>
<template>
  <p class="answer">
    <template v-for="(part, i) in parts" :key="i"
      ><strong v-if="i % 2 && part.startsWith('**')">{{
        part.slice(2, -2)
      }}</strong
      ><em v-else-if="i % 2">{{ part.slice(1, -1) }}</em
      ><template v-else>{{ part }}</template></template
    >
  </p>
</template>
<style scoped>
.answer {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.65;
  color: #23375d;
  font-size: 15px;
}
</style>
