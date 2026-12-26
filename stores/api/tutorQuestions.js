import { emptyQuestionFilters, questionQuery } from '~/utils/questionFilters'
import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

export const useTutorQuestionsStore = defineStore('tutorQuestions', {
  state: () => ({ items: [], filters:emptyQuestionFilters(), requestId:0, selectedItem: null, summary: { total: null, review: null, active: null, rejected: null }, pagination: { page: 1, limit: 10, total: 0, total_pages: 1 }, loading: false, saving: false, error: '' }),
  actions: {
    request(path, options = {}) {
      const auth = useAuthStore();
      return $fetch(path, { baseURL: useRuntimeConfig().public.apiBase,
        headers: { Authorization: `Bearer ${auth.token}` }, ...options });
    },
    async fetchSummary() { this.summary = (await this.request('/tutor/questions/summary')).data; },
    async fetchItems() {
      const requestId=++this.requestId;
      this.loading = true; this.error = '';
      try { const response = await this.request('/tutor/questions', { query: { ...questionQuery(this.filters), page: this.pagination.page, sort:this.pagination.sort, limit: this.pagination.limit } });
        if(requestId!==this.requestId)return;
        this.items = response.data || []; Object.assign(this.pagination,response.pagination||{});
      } catch (error) { if(requestId!==this.requestId)return; this.error = error?.data?.message || 'Gagal memuat soal.'; this.items = []; }
      finally { if(requestId===this.requestId)this.loading = false; }
    },
    async fetchItem(id) { this.selectedItem = (await this.request(`/tutor/questions/${id}`)).data; return this.selectedItem; },
    async save(id, payload) {
      this.saving = true;
      try { return await this.request(id ? `/tutor/questions/${id}` : '/tutor/questions', { method: id ? 'PUT' : 'POST', body: payload }); }
      finally { this.saving = false; }
    },
    async submit(id) {
      this.saving = true;
      try { return await this.request(`/tutor/questions/${id}/submit`, { method: 'PUT' }); }
      finally { this.saving = false; }
    },
    async remove(id) { return this.request(`/tutor/questions/${id}`,{method:'DELETE'}); },
  },
});
