<script setup>
import { useSupportSettingsStore } from "~/stores/api/supportSettings";
import { useAuthStore } from "~/stores/api/auth";
import SupportDial from "./SupportDial.vue";
const store = useSupportSettingsStore();
const auth = useAuthStore();
const route = useRoute();
const items = computed(() =>
  (store.general.support_channels || []).filter(
    (c) =>
      c.roles.includes(Number(auth.user?.role || 0)) &&
      (!c.pages.length ||
        c.pages.some(
          (p) => route.path === p || route.path.startsWith(p + "/"),
        )),
  ),
);
</script>
<template>
  <SupportDial
    v-if="
      store.loaded &&
      store.general.support_enabled &&
      items.length &&
      !route.path.startsWith('/practice/session/')
    "
    :key="route.path"
    :items="items"
    :faq="store.general.support_faq || []"
    :name="store.general.support_name"
  />
</template>
