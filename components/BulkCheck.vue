<script setup>
defineProps({ label: String, checked: Boolean })
defineEmits(['toggle'])
</script>

<template>
  <label class="bulk-check">
    <input type="checkbox" :aria-label="'Pilih ' + label" :checked="checked"
      @change="$emit('toggle', $event.target.checked)">
  </label>
</template>

<style scoped>
label.bulk-check {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -10px -12px;
  cursor: pointer;
}
.bulk-check input {
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: #184bb5;
  cursor: pointer;
}
</style>
