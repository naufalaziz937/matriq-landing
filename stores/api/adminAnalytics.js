import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

const requests = new WeakMap();
const endpoints = {
  overview: 'overview', userGrowth: 'user-growth', activeTrend: 'active-trend',
  roleDistribution: 'role-distribution', geography: 'geography', campusTargets: 'campus-targets',
  programTargets: 'program-targets', tryoutTrend: 'tryout-trend', scoreDistribution: 'score-distribution',
  subtests: 'subtests', studyProgress: 'study-progress', studyTime: 'study-time',
  accuracyDistribution: 'accuracy-distribution', activityHeatmap: 'activity-heatmap',
  platformStats: 'platforms', leaderboard: 'leaderboard', mostImproved: 'most-improved',
  funnel: 'funnel', recentActivity: 'recent-activity', insights: 'insights',
};

export const useAdminAnalyticsStore = defineStore('adminAnalytics', {
  state: () => ({
    ...Object.fromEntries(Object.keys(endpoints).map(key => [key, null])),
    filters: { period: '30d', date_from: '', date_to: '', role: '', province: '', campus_id: '', prodi_code: '' },
    pending: {}, loading: false, error: '', widgetErrors: {}, requestId: 0,
  }),
  actions: {
    query() { return Object.fromEntries(Object.entries(this.filters).filter(([, value]) => value !== '' && value != null)); },
    request(path, options = {}) {
      const auth = useAuthStore();
      return $fetch(path, { baseURL: useRuntimeConfig().public.apiBase,
        headers: { Authorization: `Bearer ${auth.token}` }, ...options });
    },
    async fetchEndpoint(key, query = this.query()) {
      const response = await this.request(`/admin/analytics/${endpoints[key]}`, { query });
      this[key] = response.data;
      return response.data;
    },
    cancelAnalytics() {
      requests.get(this)?.abort();
      requests.delete(this);
      this.requestId++;
      this.loading = false;
      this.pending = {};
    },
    async fetchAllAnalytics() {
      this.cancelAnalytics();
      const id = this.requestId;
      const controller = new AbortController();
      requests.set(this, controller);
      const query = this.query();
      // The current page has no widgets consuming these two datasets.
      const keys = Object.keys(endpoints).filter(key => !['studyTime', 'accuracyDistribution'].includes(key));
      this.pending = Object.fromEntries(keys.map(key => [key, true]));
      this.widgetErrors = {};
      this.error = '';
      this.loading = true;
      const worker = async () => {
        while (keys.length && !controller.signal.aborted) {
          const key = keys.shift();
          try {
            const response = await this.request('/admin/analytics/' + endpoints[key], {
              query, signal: controller.signal, retry: 0, timeout: 15000,
            });
            if (id === this.requestId) this[key] = response.data;
          } catch (error) {
            if (id !== this.requestId) return;
            this[key] = null;
            this.widgetErrors[key] = error?.data?.message || 'Gagal memuat data.';
            if (key === 'overview') this.error = 'Gagal memuat ringkasan analytics.';
          } finally {
            if (id === this.requestId) this.pending[key] = false;
          }
        }
      };
      await Promise.all(Array.from({ length: 4 }, worker));
      if (id === this.requestId) {
        this.loading = false;
        requests.delete(this);
      }
    },
  },
});
