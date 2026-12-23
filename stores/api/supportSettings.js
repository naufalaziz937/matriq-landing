import { sessionIdentity } from '~/utils/sessionIdentity'
import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

export const useSupportSettingsStore = defineStore('supportSettings', {
  state: () => ({ loaded: false, isLoading: false, data: {}, fetchedAt: 0, token: null }),
  getters: {
    general: state => state.data.general || {},
    system: state => state.data.system || {},
    users: state => state.data.users || {},
    whatsapp() { return this.general.support_whatsapp || ''; },
    instagram() { return this.general.support_instagram || ''; },
    appVersion() { return this.general.app_version || ''; },
    name() { return this.general.app_name || 'MatrIQ'; },
    logo() { return this.general.app_logo || '/mascot/logo-teks.svg'; },
  },
  actions: {
    async fetchOnce(force = false) {
      const auth = useAuthStore();
      if (auth.loggingOut) return;
      const token = auth.token || null;
      if (this.isLoading || (!force && this.loaded && this.token === sessionIdentity(token) && Date.now() - this.fetchedAt < 30000)) return;
      if (sessionIdentity(token) !== this.token) this.data = {};
      this.isLoading = true;
      try {
        const response = await $fetch('/settings/public', {
          baseURL: useRuntimeConfig().public.apiBase,
          headers: token ? { Authorization: 'Bearer ' + token } : undefined,
        });
        if (sessionIdentity(auth.token) !== sessionIdentity(token)) return;
        this.data = response.data || {};
        this.token = sessionIdentity(token);
        this.fetchedAt = Date.now();
        this.loaded = true;
      } catch { /* Keep the last successful configuration during a transient outage. */ }
      finally {
        this.isLoading = false;
        if (sessionIdentity(auth.token) !== sessionIdentity(token)) void this.fetchOnce(true);
      }
    },
  },
});
