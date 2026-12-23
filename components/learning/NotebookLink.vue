<script setup>
import { BookOpen } from "lucide-vue-next";
defineProps({ source: String });
</script>
<template>
  <NuxtLink
    :to="{ path: '/practice/notebook', query: { source } }"
    class="book-link"
    ><BookOpen :size="19" />Buku Kesalahan</NuxtLink
  >
</template>
<style scoped>
.book-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 8px 13px;
  border: 2px solid #92213b;
  border-radius: 12px;
  box-shadow: 2px 3px #92213b;
  background: #fff6f6;
  color: #a21832;
  font-size: 14px;
  font-weight: 800;
  transition: transform 0.16s;
}
.book-link svg {
  color: #d52039;
}
.book-link:hover {
  transform: translateY(-2px);
}
</style>
