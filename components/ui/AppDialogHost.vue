<template>
  <AlertModal
    :model-value="dialog.state.open"
    :type="dialog.state.current?.type || 'info'"
    :title="dialog.state.current?.title || ''"
    :message="dialog.state.current?.message || ''"
    :confirm-text="dialog.state.current?.confirmText || 'Mengerti'"
    :cancel-text="dialog.state.current?.cancelText || 'Batal'"
    :show-cancel="dialog.state.current?.showCancel || false"
    :busy="dialog.state.busy"
    :error="dialog.state.error"
    :input="dialog.state.current?.input || null"
    :input-value="dialog.state.inputValue"
    @confirm="dialog.submit()"
    @cancel="dialog.cancel()"
    @update:input-value="dialog.state.inputValue = $event"
  />
</template>

<script setup lang="ts">
import AlertModal from '~/components/ui/AlertModal.vue';
const { $appDialog: dialog } = useNuxtApp();
</script>
