import {defineStore} from 'pinia';
import {useAuthStore} from '~/stores/api/auth';
const requests = new WeakMap();
export const useUserDashboardStore=defineStore('userDashboard',{
  state:()=>({dashboard: /** @type {import('../../types/api').Dashboard | null} */ (null),
    stats: /** @type {import('../../types/api').Dashboard['stats'] | null} */ (null),
    target: /** @type {import('../../types/api').Dashboard['target'] | null} */ (null),progress:null,recentActivities:[],recommendations:[],
    tryoutTrend: /** @type {import('../../types/api').Recap[]} */ ([]),subtestPerformance:[],isLoading:false,error:''}),
  actions:{
    async fetchUserDashboard(){
      const auth=useAuthStore();
      const token=auth.token;
      const pending=requests.get(this);
      if(pending && pending.token===token)return pending.promise;
      const entry={token,promise:this.loadDashboard(token)};
      requests.set(this,entry);
      try{
        return await entry.promise;
      }finally{
        if(requests.get(this)===entry)requests.delete(this);
      }
    },
    async loadDashboard(token){
      this.isLoading=true;this.error='';
      const auth=useAuthStore();
      try{
        const response=await $fetch('/user/dashboard',{baseURL:useRuntimeConfig().public.apiBase,headers:{Authorization:`Bearer ${token}`},timeout:65000,retry:0});
        if(auth.token!==token)return null;
        const data=response.data;
        this.dashboard=data;this.stats=data.stats;this.target=data.target;this.progress=data.daily_progress;
        this.recentActivities=data.recent_activities||[];this.recommendations=data.recommendations||[];this.tryoutTrend=data.tryout_trend||[];this.subtestPerformance=data.subtest_performance||[];
        return data;
      }catch(e){if(auth.token===token){this.error=e?.data?.message||'Gagal memuat dashboard.';this.dashboard=null;}return null;}
      finally{if(auth.token===token)this.isLoading=false;}
    },
  },
});
