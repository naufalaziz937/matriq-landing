<template>
  <Teleport to="body">
    <Transition name="app-dialog">
      <div
        v-if="modelValue"
        data-lenis-prevent
        class="fixed inset-0 z-[100] grid place-items-center overflow-y-auto overscroll-contain bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6"
        @click.self="!busy && emit('cancel')"
      >
        <section
          :role="type === 'input' ? 'dialog' : 'alertdialog'"
          :aria-busy="busy"
          aria-modal="true" v-app-modal="() => !busy && emit('cancel')"
          aria-labelledby="app-dialog-title"
          aria-describedby="app-dialog-message"
          class="app-dialog-frame my-auto w-full max-w-md rounded-3xl border border-white/70 bg-white shadow-2xl outline-none"
          tabindex="-1"
        >
          <header>
            <div class="flex items-start gap-4 text-left">
              <div
                class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
                :class="tone.icon"
                aria-hidden="true"
              >
                <component :is="tone.component" class="h-6 w-6" />
              </div>
              <div class="min-w-0 flex-1 pt-0.5">
                <h2 id="app-dialog-title" class="text-lg font-bold text-slate-900 sm:text-xl">
                  {{ title }}
                </h2>
              </div>
              <button
                v-if="!busy"
                type="button"
                aria-label="Tutup dialog"
                class="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                @click="emit('cancel')"
              >
                <X class="h-5 w-5" />
              </button>
            </div>
          </header>
          <div class="app-dialog-body">
            <p id="app-dialog-message" class="learning-content whitespace-pre-line text-sm leading-6 text-slate-600">{{ message }}</p>
            <img v-if="mascot" :src="mascot" width="64" height="64" alt="" class="mx-auto mt-4 size-16 object-contain motion-safe:animate-[learning-enter_.24s_ease-out]" />

            <label v-if="input" class="mt-5 block text-sm font-semibold text-slate-700">
              {{ input.label || 'Jawaban' }}
              <input
                data-modal-focus
                :value="inputValue"
                :type="input.type || 'text'"
                :placeholder="input.placeholder || ''"
                :required="input.required"
                :maxlength="input.maxlength"
                class="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                @input="emit('update:inputValue', ($event.target as HTMLInputElement).value)"
                @keydown.enter.prevent="emit('confirm')"
              >
            </label>

            <p v-if="error" role="alert" class="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {{ error }}
            </p>

          </div>
          <footer>
              <button
                v-if="showCancel"
                data-modal-focus
                type="button"
                :disabled="busy"
                class="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                @click="emit('cancel')"
              >
                {{ cancelText }}
              </button>
              <button
                data-modal-focus
                type="button"
                :disabled="busy || (input?.required && !inputValue.trim())"
                class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                :class="tone.button"
                @click="emit('confirm')"
              >
                <LoaderCircle v-if="busy" class="h-4 w-4 animate-spin" aria-hidden="true" />
                {{ busy ? 'Memproses…' : confirmText }}
              </button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { AlertTriangle, CheckCircle2, CircleHelp, Info, LoaderCircle, Trophy, X, XCircle } from 'lucide-vue-next';
import type { AppDialogType } from '~/types/app-dialog';

const props = withDefaults(defineProps<{
  modelValue: boolean;
  type: AppDialogType;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  showCancel: boolean;
  busy: boolean;
  error: string;
  input: null | { label?: string; type?: string; placeholder?: string; required?: boolean; maxlength?: number };
  inputValue: string;
}>(), { input: null });
const emit = defineEmits<{
  confirm: [];
  cancel: [];
  'update:inputValue': [value: string];
}>();
const mascot = computed(() => ({
  success: '/mascot/senang.svg',
  error: '/mascot/thumbs.svg',
  achievement: '/mascot/senang.svg',
  'practice-completion': '/mascot/tingkat.svg',
} as Partial<Record<AppDialogType, string>>)[props.type]);

const tone = computed(() => ({
  success: { component: CheckCircle2, icon: 'bg-emerald-50 text-emerald-700', button: 'bg-emerald-700 hover:bg-emerald-800 focus-visible:ring-emerald-600' },
  error: { component: XCircle, icon: 'bg-rose-50 text-rose-700', button: 'bg-rose-700 hover:bg-rose-800 focus-visible:ring-rose-600' },
  warning: { component: AlertTriangle, icon: 'learning-tone-yellow', button: 'bg-amber-800 hover:bg-amber-900 focus-visible:ring-amber-700' },
  info: { component: Info, icon: 'bg-blue-50 text-blue-700', button: 'bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-600' },
  confirmation: { component: CircleHelp, icon: 'bg-blue-50 text-blue-700', button: 'bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-600' },
  input: { component: Info, icon: 'bg-blue-50 text-blue-700', button: 'bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-600' },
  achievement: { component: Trophy, icon: 'learning-tone-yellow', button: 'bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-600' },
  'practice-completion': { component: Trophy, icon: 'learning-tone-orange', button: 'bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-600' },
}[props.type]));

</script>

<style scoped>
.app-dialog-enter-active, .app-dialog-leave-active { transition: opacity .18s ease, transform .18s ease; }
.app-dialog-enter-from, .app-dialog-leave-to { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .app-dialog-enter-active, .app-dialog-leave-active { transition: none; } }
</style>
