<script setup>
import { useSupportSettingsStore } from "~/stores/api/supportSettings";
import { useAuthStore } from "~/stores/api/auth";
import SupportDial from "./SupportDial.vue";
const store = useSupportSettingsStore();
const auth = useAuthStore();
const route = useRoute();
const role = computed(() => Number(auth.user?.role || 0));
const items = computed(() =>
  (store.general.support_channels || []).filter(
    (c) =>
      c.roles.includes(role.value) &&
      (!c.pages.length ||
        c.pages.some(
          (p) => route.path === p || route.path.startsWith(p + "/"),
        )),
  ),
);
</script>
<template>
  <Teleport to="body">
    <SupportDial
      v-if="
        store.loaded &&
        store.general.support_enabled &&
        ([2, 3].includes(role) || (role === 0 && items.length))
      "
      :items="items"
      :faq="store.general.support_faq || []"
      :name="store.general.support_name"
    />
  </Teleport>
</template>
