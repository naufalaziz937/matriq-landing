import {defineStore} from 'pinia';
import {useAuthStore} from '~/stores/api/auth';
export const useTutorInsightsStore=defineStore('tutorInsights',{
  state:()=>({period:'all',sequence:0,moderation:[],analytics:null,studentInsights:null,loading:false,error:''}),
  actions:{
    request(path,period){const auth=useAuthStore();return $fetch(`/tutor/${path}`,{query:period&&period!=='all'?{period}:undefined,baseURL:useRuntimeConfig().public.apiBase,headers:{Authorization:`Bearer ${auth.token}`}});},
    async fetchSection(name,period='all'){
      const seq=++this.sequence
      this.period=period
      this.loading=true
      this.error=''
      const key=name==='student-insights'?'studentInsights':name
      try{
        const result=await this.request(name,period)
        if(seq===this.sequence)this[key]=result.data
      } catch(e){
        if(seq===this.sequence){
          this[key]=name==='moderation'?[]:null
          this.error=e?.data?.message||'Gagal memuat data Tutor.'
        }
      } finally{
        if(seq===this.sequence)this.loading=false
      }
    },
  },
});
