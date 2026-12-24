import {usePlanning} from '~/composables/usePlanning'
import {useAuthStore} from '~/stores/api/auth'

export function useFocusClock(){
 const auth=useAuthStore(),route=useRoute()
 const {call,busy,error}=usePlanning('focus')
 const uid=computed(()=>Number(auth.user?.role)===2?auth.user.user_id:null)
 const key=()=> 'matriq.focus.'+uid.value
 const defaults=()=>({minutes:25,goal:4,activity:'Latihan Soal',auto:false,rest:0,short:5,long:15,strict:false,pauseOnLeave:true,notify:false})
 const prefs=reactive(defaults())
 const data=ref(null),now=ref(Date.now()),hidden=ref(false),done=ref(false),page=ref(0)
 const current=computed(()=>data.value?.current)
 const onPage=computed(()=>route.path==='/tools'&&route.query.tab==='focus')
 const active=computed(()=>!!current.value||!!prefs.rest)
 const remaining=computed(()=>{
 const c=current.value
 if(!c)return Math.max(0,prefs.rest?prefs.rest-now.value:prefs.minutes*60000)
 return Math.max(0,c.remaining-(c.anchor?now.value-c.anchor:0))
 })
 const time=computed(()=>{
 const s=Math.ceil(remaining.value/1000)
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 })
 let offset=0,timer,last=0,channel,stop
 function persist(){if(uid.value)try{localStorage.setItem(key(),JSON.stringify(prefs))}catch{}}
 async function send(op='summary',n=0){
 if(!uid.value||busy.value)return
 const user=uid.value,prior=current.value
 const args=op==='start'?{id:crypto.randomUUID(),activity:prefs.activity,minutes:prefs.minutes}:{id:prior?.id,rev:prior?.rev}
 last=Date.now()
 const res=await call(op,{...args,page:n})
 if(uid.value!==user){if(uid.value)send();return}
 if(!res)return
 offset=res.now-Date.now();now.value=res.now
 data.value=res;page.value=n
 if(res.current||op==='reset'){prefs.rest=0;done.value=false}
 if(prior&&!res.current&&res.history?.[0]?.id===prior.id){
 done.value=true
 if(prefs.notify&&'Notification' in window&&Notification.permission==='granted'){
 try{new Notification('Sesi fokus selesai',{body:'Saatnya istirahat.',tag:'matriq-'+prior.id,silent:false})}catch{}
 }
 if(prefs.auto&&res.sessions<prefs.goal)rest(res.sessions%4?prefs.short:prefs.long)
 }
 if(op!=='summary'){hidden.value=false;channel?.postMessage(user)}
 }
 function rest(m){
 if(current.value)return
 prefs.rest=m?Date.now()+offset+m*60000:0
 hidden.value=false;done.value=false;persist()
 }
 function tick(){
 if(!uid.value||!active.value)return
 now.value=Date.now()+offset
 if(prefs.rest&&remaining.value===0&&!document.hidden){
 rest(0)
 if(!document.hidden&&prefs.auto&&data.value?.sessions<prefs.goal)send('start')
 }else if(current.value&&!remaining.value&&!busy.value&&Date.now()-last>3000)send()
 }
 function visible(){if(!document.hidden&&uid.value){tick();if(active.value&&Date.now()-last>30000)send()}}
 function reset(user){
 data.value=null;error.value='';hidden.value=false;done.value=false
 Object.assign(prefs,defaults())
 if(!user)return
 try{Object.assign(prefs,JSON.parse(localStorage.getItem(key())||'{}'))}catch{}
 if(prefs.rest<Date.now())prefs.rest=0
 send()
 }
 onMounted(()=>{
 stop=watch(uid,reset,{immediate:true})
 watch(prefs,persist)
 if('BroadcastChannel' in window){
 channel=new BroadcastChannel('matriq-focus')
 channel.onmessage=e=>{if(e.data===uid.value)send()}
 }
 timer=setInterval(tick,500)
 document.addEventListener('visibilitychange',visible)
 window.addEventListener('online',visible)
 })
 onBeforeUnmount(()=>{stop?.();channel?.close();clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible)})
 return reactive({data,current,time,remaining,active,prefs,done,busy,error,hidden,page,onPage,send,rest})
}
