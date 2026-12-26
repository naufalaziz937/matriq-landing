import { directory } from '~/utils/campusCatalog'
import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

export const useProfileStore = defineStore('profile', {
  state: () => ({ profileData: /** @type {import('../../types/api').Profile | null} */ (null),
    user: /** @type {import('../../types/api').Account | null} */ (null),
    studentProfile: /** @type {import('../../types/api').Student | null} */ (null),
    target: /** @type {import('../../types/api').Target | null} */ (null),
    tutorProfile: /** @type {import('../../types/api').Tutor | null} */ (null),
    summary: /** @type {import('../../types/api').Profile['summary'] | null} */ (null),
    performance: /** @type {import('../../types/api').Profile['performance'] | null} */ (null),
    recentContent: /** @type {NonNullable<import('../../types/api').Profile['recent_content']>} */ ([]),
    provinces: /** @type {import('../../types/api').Province[]} */ ([]),
    cities: /** @type {import('../../types/api').City[]} */ ([]),
    campuses: /** @type {import('../../types/api').Campus[]} */ ([]),
    programs: /** @type {import('../../types/api').Program[]} */ ([]), isLoading: false, isSaving: false, isUploadingPhoto: false, error: '' }),
  actions: {
    async request(path, options = {}) {
      const auth = useAuthStore();
      return $fetch(path, { baseURL: useRuntimeConfig().public.apiBase, headers: { Authorization: `Bearer ${auth.token}` }, ...options });
    },
    setProfile(data) {
      this.profileData = data; this.user = data?.user || null; this.studentProfile = data?.profile || null;
      this.target = data?.target || null; this.tutorProfile = data?.tutor_profile || null;
      this.summary = data?.summary || null; this.performance = data?.performance || null; this.recentContent = data?.recent_content || [];
      if (data?.user) {
        const auth = useAuthStore();
        auth.user = { ...(auth.user || {}), ...data.user, ...(data.role === 2 ? { profile: data.profile, target: data.target } : {}) };
        if (import.meta.client) localStorage.setItem('user', JSON.stringify(auth.user));
      }
    },
    async fetchProfile() {
      this.isLoading = true; this.error = '';
      try { const response = await this.request('/profile'); this.setProfile(response.data); return response.data; }
      catch (error) { this.error = error?.data?.message || 'Gagal memuat profil.'; this.profileData = null; return null; }
      finally { this.isLoading = false; }
    },
    async save(path, payload) {
      this.isSaving = true; this.error = '';
      try { const response = await this.request(path, { method: 'PUT', body: payload }); this.setProfile(response.data); return response.data; }
      catch (error) { this.error = error?.data?.message || 'Gagal menyimpan perubahan.'; throw error; }
      finally { this.isSaving = false; }
    },
    updateCommonProfile(payload) { return this.save('/profile', payload); },
    updateStudentProfile(payload) { return this.save('/profile/student', payload); },
    updateTarget(payload) { return this.save('/profile/target', payload); },
    updateTutorProfile(payload) { return this.save('/profile/tutor', payload); },
    async uploadPhoto(file) {
      this.isUploadingPhoto = true; this.error = '';
      try { const body = new FormData(); body.append('foto_profile', file); const response = await this.request('/profile/photo', { method: 'PUT', body }); this.setProfile(response.data); return response.data; }
      catch (error) { this.error = error?.data?.message || 'Gagal mengunggah foto.'; throw error; }
      finally { this.isUploadingPhoto = false; }
    },
    async changePassword(payload) {
      this.isSaving = true; this.error = '';
      try { await this.request('/auth/reset-password', { method: 'PUT', body: payload }); return true; }
      catch (error) { this.error = error?.data?.message || 'Gagal mengubah kata sandi.'; throw error; }
      finally { this.isSaving = false; }
    },
    async fetchProvinces() { const response = await this.request('/wilayah/provinsi'); this.provinces = response.data || []; return this.provinces; },
    async fetchCities(code) { if (!code) { this.cities = []; return []; } const response = await this.request('/wilayah/kota-kab', { query: { provinsi_kode: code } }); this.cities = response.data || []; return this.cities; },
    async fetchCampuses() { this.campuses = await directory(useRuntimeConfig().public.apiBase); return this.campuses; },
    async fetchPrograms(campusId) { if (!campusId) { this.programs = []; return []; } const response = await this.request(`/kampus/${campusId}/prodi?target=1`); this.programs = response.data || []; return this.programs; },
  },
});
