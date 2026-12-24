import { defineStore } from 'pinia';
import { useAuthStore } from '~/stores/api/auth';

export const useUserPracticeStore = defineStore('userPractice', {
  state: () => ({ summary:null,subtests:[],levels:[],selectedSubtest:null,categories:[],selectedCategoryIds:[],selectedLevels:[],availability:null,recentSessions:[],currentSession:null,currentQuestionIndex:0,sessionResult:null,isLoading:false,isStarting:false,isAnswering:false,isCompleting:false,error:'' }),
  actions: {
    request(path='',options={}) { const auth=useAuthStore();return $fetch(`/user/practice${path}`,{baseURL:useRuntimeConfig().public.apiBase,headers:{Authorization:`Bearer ${auth.token}`},...options}); },
    async fetchPracticeOverview(){this.isLoading=true;this.error='';try{const data=(await this.request()).data;this.summary=data.summary;this.subtests=data.subtests||[];this.levels=data.levels||[];this.recentSessions=data.recent_sessions||[];return data;}catch(e){this.error=e?.data?.message||'Gagal memuat latihan.';return null;}finally{this.isLoading=false;}},
    async fetchCategories(code){this.selectedSubtest=code;this.categories=[];this.selectedCategoryIds=[];this.availability=null;this.error='';try{this.categories=(await this.request(`/subtests/${encodeURIComponent(code)}/categories`)).data||[];return this.categories;}catch(e){this.error=e?.data?.message||'Gagal memuat kategori.';return[];}},
    async fetchAvailability() {
      const selection = () => new URLSearchParams({
        subtest: this.selectedSubtest || '',
        category_ids: this.selectedCategoryIds.join(','),
        levels: this.selectedLevels.join(','),
      }).toString();
      const query = selection();
      this.availability = null;
      if (!this.selectedSubtest || !this.selectedCategoryIds.length || !this.selectedLevels.length) return null;
      this.error = '';
      try {
        const { data } = await this.request(`/availability?${query}`);
        if (query === selection()) this.availability = data;
        return data;
      } catch (error) {
        if (query === selection()) this.error = error?.data?.message || 'Gagal memeriksa soal tersedia.';
        return null;
      }
    },
    async startSession(config){this.isStarting=true;this.error='';try{const data=(await this.request('/session',{method:'POST',body:config})).data;this.currentSession=data;this.currentQuestionIndex=0;this.sessionResult=null;return data;}catch(e){this.error=e?.data?.message||'Gagal memulai latihan.';return null;}finally{this.isStarting=false;}},
    async fetchSession(id){this.isLoading=true;this.error='';try{this.currentSession=(await this.request(`/session/${encodeURIComponent(id)}`)).data;return this.currentSession;}catch(e){this.error=e?.data?.message||'Gagal memuat sesi.';return null;}finally{this.isLoading=false;}},
    async submitAnswer(sessionId,questionId,selectedAnswer){this.isAnswering=true;this.error='';try{return(await this.request(`/session/${encodeURIComponent(sessionId)}/answer`,{method:'POST',body:{question_id:questionId,selected_answer:selectedAnswer,clear:!selectedAnswer}})).data;}catch(e){this.error=e?.data?.message||'Gagal menyimpan jawaban.';return null;}finally{this.isAnswering=false;}},
    async completeSession(id){this.isCompleting=true;this.error='';try{this.sessionResult=(await this.request(`/session/${encodeURIComponent(id)}/complete`,{method:'PUT'})).data;if(this.currentSession)this.currentSession.status='completed';return this.sessionResult;}catch(e){this.error=e?.data?.message||'Gagal menyelesaikan latihan.';return null;}finally{this.isCompleting=false;}},
    async fetchSessionResult(id){this.isLoading=true;this.error='';try{this.sessionResult=(await this.request(`/session/${encodeURIComponent(id)}/result`)).data;return this.sessionResult;}catch(e){this.error=e?.data?.message||'Gagal memuat hasil.';return null;}finally{this.isLoading=false;}},
  },
});
