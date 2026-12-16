export type AppDialogType = 'success' | 'error' | 'warning' | 'info' | 'confirmation' | 'input' | 'achievement' | 'practice-completion';
export type AppDialogOptions = {
  type?: AppDialogType;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  input?: { label?: string; type?: string; placeholder?: string; required?: boolean; maxlength?: number };
};
export type AppDialogState = {
  open: boolean;
  busy: boolean;
  error: string;
  inputValue: string;
  current: null | (AppDialogOptions & { type: AppDialogType; title: string; confirmText: string; cancelText: string; showCancel: boolean; onConfirm?: (value: string) => Promise<unknown> | unknown });
};
export type AppDialogApi = {
  state: AppDialogState;
  alert(options: AppDialogOptions): Promise<void>;
  confirm(options: AppDialogOptions, action?: (value: string) => Promise<unknown> | unknown): Promise<boolean>;
  input(options: AppDialogOptions): Promise<string | null>;
  submit(): Promise<void>;
  cancel(): void;
};

declare module '#app' {
  interface NuxtApp { $appDialog: AppDialogApi }
}
declare module 'vue' {
  interface ComponentCustomProperties { $appDialog: AppDialogApi }
}

export {};
