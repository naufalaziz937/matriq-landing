<script setup>
import ResultNav from '~/components/practice/ResultNav.vue'
import Workspace from '~/components/practice/Workspace.vue'
import RichText from '~/components/practice/RichText.vue'
import {describeAnswer} from '~/utils/response'
import SaveItem from '~/components/SaveItem.vue'
import {computed,onMounted,onUnmounted,ref,watch} from 'vue';
import {ArrowLeft,Brain,Check,CircleCheck,CircleX,Clock3,ChevronRight,RotateCcw,Image as ImageIcon} from 'lucide-vue-next';
import {useAuthStore} from '~/stores/api/auth';import {useUserPracticeStore} from '~/stores/api/userPractice';import {canAccessPage} from '~/utils/roles';
definePageMeta({layout:'default'});const auth=useAuthStore(),store=useUserPracticeStore(),route=useRoute(),ready=ref(false),selected=ref(''),secondsLeft=ref(0),reviewFilter=ref('all');const {$appDialog}=useNuxtApp();let ticker,serverOffset=0,refreshingExpired=false;const session=computed(()=>store.currentSession),question=computed(()=>session.value?.questions?.[store.currentQuestionIndex]),answered=computed(()=>session.value?.questions?.filter(q=>q.answered).length||0),reviewQuestions=computed(()=>{const rows=store.sessionResult?.review||[];return rows.map((q,index)=>{const number=Number(q.question_number);return {...q,question_number:Number.isSafeInteger(number)&&number>0?number:index+1};}).filter(q=>reviewFilter.value==='all'||q.is_correct!==true);}),clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
watch(()=>store.currentQuestionIndex,()=>{selected.value=question.value?.selected_answer||'';});
async function load(){store.sessionResult=null;store.currentSession=null;store.currentQuestionIndex=0;const data=await store.fetchSession(route.params.id);if(data){serverOffset=new Date(data.server_time).getTime()-Date.now();if(data.status==='completed'){ await store.fetchSessionResult(route.params.id); if(route.query.view==='review'||route.hash==='#review'){ await nextTick(); scrollToContent(document.getElementById('review')); } }else updateClock();}}
function updateClock(){if(!session.value)return;secondsLeft.value=Math.max(0,Math.ceil((new Date(session.value.deadline_at).getTime()-(Date.now()+serverOffset))/1000));if(secondsLeft.value===0&&session.value.status==='in_progress'&&!refreshingExpired){refreshingExpired=true;void load().finally(()=>{refreshingExpired=false;});}}
async function finish() {
  if (!session.value || store.isCompleting) return;
  const completed = await $appDialog.confirm({
    title: 'Kumpulkan latihan?',
    message: 'Jawaban yang sudah tersimpan akan dinilai. Setelah dikumpulkan, jawaban tidak dapat diubah.',
    confirmText: 'Kumpulkan',
  }, async () => {
    const result = await store.completeSession(session.value.session_id);
    if (!result) throw new Error(store.error || 'Gagal menyelesaikan latihan.');
  });
  if (completed) {
    recordStage('result')
    await $appDialog.alert({
      type: 'practice-completion',
      message: 'Hasil latihanmu sudah siap. Buka pembahasan untuk meninjau jawabanmu.',
      confirmText: 'Lihat hasil',
    });
    document.querySelector('#practice-result-title')?.focus();
  }
}
onMounted(async()=>{auth.initializeAuth();if(!auth.token)return navigateTo('/login');const user=await auth.fetchCurrentUser();if(Number(user?.role)!==2||!canAccessPage(user?.role,'practice.attempt'))return navigateTo('/dashboard');if(user?.is_activate!==true)return navigateTo('/dashboard');ready.value=true;await load();ticker=setInterval(updateClock,1000);});onUnmounted(()=>clearInterval(ticker));
</script>
<template>
 <div class="learning-page learning-content !max-w-7xl"><NuxtLink v-if="!question&&!store.sessionResult" to="/practice" class="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-container"><ArrowLeft class="h-4 w-4"/>Kembali ke Practice</NuxtLink>
  <div v-if="store.error&&!question" role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-white p-4 text-sm text-rose-700"><span>{{store.error}}</span><button class="inline-flex items-center gap-1 font-semibold" @click="load"><RotateCcw class="h-4 w-4"/>Muat ulang</button></div>
  <div v-if="!ready||store.isLoading" class="h-96 animate-pulse rounded-3xl bg-slate-200"/>
  <section v-else-if="store.sessionResult" class="space-y-5"><ResultNav/><div class="rounded-3xl border border-soft-blue bg-surface-white p-5 text-center shadow-sm sm:p-8"><img :src="store.sessionResult.accuracy >= 70 ? '/mascot/senang.svg' : '/mascot/thumbs.svg'" width="80" height="80" alt="" class="mx-auto size-20 object-contain"><h1 id="practice-result-title" tabindex="-1" class="mt-3 text-2xl font-bold">Latihan Selesai</h1><p class="mt-2 text-sm text-on-surface-variant">{{store.sessionResult.subtest}} · {{store.sessionResult.category_names.join(', ')}}</p><strong class="mt-4 block text-3xl text-primary-container">Nilai {{store.sessionResult.accuracy}}%</strong><div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5"><div v-for="x in [{label:'Total',value:store.sessionResult.question_count},{label:'Benar',value:store.sessionResult.correct_count},{label:'Salah',value:store.sessionResult.wrong_count},{label:'Kosong',value:store.sessionResult.unanswered_count},{label:'Durasi',value:clock(store.sessionResult.duration_seconds)}]" :key="x.label" class="rounded-2xl bg-surface-container-low p-3"><p class="text-xs text-outline">{{x.label}}</p><strong>{{x.value}}</strong></div></div></div>
   <section id="review" tabindex="-1" class="learning-card scroll-mt-20"><ResultNav/><h2 class="text-lg font-bold">Review Soal</h2><div class="mt-3 flex gap-2"><button class="rounded-xl border px-3 py-2 text-sm" :class="reviewFilter === 'all' ? 'bg-primary-container text-white' : ''" @click="reviewFilter='all'">Semua</button><button class="rounded-xl border px-3 py-2 text-sm" :class="reviewFilter === 'incorrect' ? 'bg-primary-container text-white' : ''" @click="reviewFilter='incorrect'">Belum tepat</button></div><div class="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10"><a v-for="q in reviewQuestions" :key="q.question_id" :href="`#q-${q.question_id}`" class="rounded-xl py-2 text-center text-sm font-bold text-white" :class="q.is_correct===true?'bg-emerald-600':q.is_correct===false?'bg-rose-600':'bg-slate-400'">{{q.question_number}}</a></div><div v-for="q in reviewQuestions" :id="`q-${q.question_id}`" :key="q.question_id" class="mt-5 scroll-mt-6 border-t border-soft-blue pt-5"><p class="text-xs font-semibold text-primary-container">Soal {{q.question_number}} · {{q.is_correct===true?'Benar':q.is_correct===false?'Salah':'Tidak dijawab'}}</p><SaveItem kind="practice" :item="q.question_id"/><h3 class="mt-2 whitespace-pre-wrap font-semibold"><RichText :text="q.question"/></h3><img v-if="q.question_image_url" :src="q.question_image_url" alt="Gambar soal" class="mt-3 max-h-[28rem] max-w-full rounded-xl object-contain"/><div v-if="['multi','matrix','short'].includes(q.question_type)" class="my-3 whitespace-pre-line"><p>Jawabanmu · {{describeAnswer(q,q.selected_answer)}}</p><strong>Kunci · {{describeAnswer(q,q.correct_answer)}}</strong></div><div v-else class="mt-3 space-y-2"><div v-for="o in q.options" :key="o.key" class="rounded-xl border p-3 text-sm" :class="o.key===q.correct_answer?'border-emerald-400 bg-emerald-50':o.key===q.selected_answer?'border-rose-400 bg-rose-50':'border-soft-blue'"><strong>{{o.key}}.</strong> {{o.text}} <span v-if="o.key===q.selected_answer">· Jawabanmu</span><span v-if="o.key===q.correct_answer">· Kunci</span></div></div><p class="mt-3 whitespace-pre-wrap rounded-xl bg-pale-blue p-3 text-sm"><strong>Pembahasan:</strong> <RichText :text="q.explanation"/></p><img v-if="q.explanation_image_url" :src="q.explanation_image_url" alt="Gambar pembahasan" class="mt-3 max-h-[28rem] max-w-full rounded-xl object-contain"/></div></section></section>
  <Workspace v-else-if="session?.status==='in_progress'&&question" :time="clock(secondsLeft)" @finish="finish"/>
 </div>
</template>
