import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

export const useQuestionDependenciesStore = defineStore('questionDependencies', {
  state: () => ({
    categories: /** @type {import('../../types/api').Category[]} */ ([]), isLoadingCategories: false,
    categoryError: '', categoryRequestId: 0,
  }),
  actions: {
    request(path, query) {
      const auth = useAuthStore();
      return $fetch(path, { baseURL: useRuntimeConfig().public.apiBase, headers: { Authorization: `Bearer ${auth.token}` }, query });
    },
    async fetchCategories(subtest) {
      const current = ++this.categoryRequestId;
      this.categories = []; this.categoryError = '';
      if (!subtest) { this.isLoadingCategories = false; return; }
      this.isLoadingCategories = true;
      try {
        const response = await this.request('/question-materials/categories', { subtests: Array.isArray(subtest) ? subtest.join(',') : subtest });
        if (current === this.categoryRequestId) this.categories = Array.isArray(response?.data) ? response.data : [];
      } catch (error) {
        if (current === this.categoryRequestId) this.categoryError = error?.data?.message || 'Gagal memuat kategori.';
      } finally { if (current === this.categoryRequestId) this.isLoadingCategories = false; }
    },
  },
});
