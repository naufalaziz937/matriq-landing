import { reactive } from 'vue';

import type { AppDialogType as DialogType } from '~/types/app-dialog';
type DialogInput = { label?: string; type?: string; placeholder?: string; required?: boolean; maxlength?: number };
type DialogOptions = {
  type?: DialogType;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  input?: DialogInput;
};
type ActiveDialog = {
  type: DialogType;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  showCancel: boolean;
  input: DialogInput | null;
  onConfirm?: (value: string) => Promise<unknown> | unknown;
};

export default defineNuxtPlugin(() => {
  const state = reactive({
    open: false,
    busy: false,
    error: '',
    inputValue: '',
    current: null as ActiveDialog | null,
  });
  let settle: ((value: boolean | string | null) => void) | null = null;

  function close(value: boolean | string | null) {
    state.open = false;
    state.busy = false;
    state.error = '';
    const resolve = settle;
    settle = null;
    const previous = state.current;
    window.setTimeout(() => { if (!state.open && state.current === previous) state.current = null; }, 200);
    resolve?.(value);
  }

  function show(options: DialogOptions, mode: 'alert' | 'confirm' | 'input', onConfirm?: ActiveDialog['onConfirm']) {
    if (settle) return Promise.resolve(mode === 'input' ? null : false);
    const type = mode === 'confirm' ? options.type || 'confirmation' : mode === 'input' ? 'input' : options.type || 'info';
    state.current = {
      type,
      title: options.title || ({ success: 'Berhasil', error: 'Terjadi Kesalahan', warning: 'Perhatian', confirmation: 'Konfirmasi', input: 'Masukkan Data', info: 'Informasi', achievement: 'Pencapaian baru', 'practice-completion': 'Latihan selesai' }[type]),
      message: options.message,
      confirmText: options.confirmText || (mode === 'confirm' ? 'Ya, lanjutkan' : mode === 'input' ? 'Simpan' : 'Mengerti'),
      cancelText: options.cancelText || 'Batal',
      showCancel: mode !== 'alert',
      input: mode === 'input' ? options.input || {} : null,
      onConfirm,
    };
    state.inputValue = '';
    state.error = '';
    state.open = true;
    return new Promise<boolean | string | null>(resolve => { settle = resolve; });
  }

  async function confirm() {
    if (!state.open || state.busy || !state.current || (state.current.input?.required && !state.inputValue.trim())) return;
    if (state.current.onConfirm) {
      state.busy = true;
      state.error = '';
      try {
        await state.current.onConfirm(state.inputValue);
        close(true);
      } catch (error: any) {
        state.error = error?.data?.message || error?.message || 'Tindakan gagal. Silakan coba lagi.';
        state.current.type = 'error';
        state.current.title = 'Tindakan gagal';
        state.busy = false;
      }
      return;
    }
    close(state.current.input ? state.inputValue : true);
  }

  function cancel() {
    if (state.busy) return;
    close(state.current?.input ? null : false);
  }

  const api = {
    state,
    alert(options: DialogOptions) { return show(options, 'alert').then(() => undefined); },
    confirm(options: DialogOptions, action?: ActiveDialog['onConfirm']) { return show(options, 'confirm', action).then(value => value === true); },
    input(options: DialogOptions) { return show(options, 'input').then(value => typeof value === 'string' ? value : null); },
    submit: confirm,
    cancel,
  };

  return { provide: { appDialog: api } };
});
