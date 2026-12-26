import { useAuthStore } from "~/stores/api/auth"

export function useRoom(){
  const auth=useAuthStore(), route=useRoute(), router=useRouter()
  const baseURL=useRuntimeConfig().public.apiBase
  const catalog=ref(), room=shallowRef(), busy=ref(false), error=ref(""), notice=ref(""), reconnect=ref(false)
  const code=ref(String(route.query.room||"").trim().toUpperCase())
  const clock=ref(0), mine=computed(()=>room.value?.players.find(p=>p.id===room.value.me))
  const host=computed(()=>room.value?.me===room.value?.host)
  const phase=computed(()=>room.value?.phase)
  let sample=0, offset=0, ticker, controller, retryTimer, disposed=false, nonce
  const life=new AbortController()
  const send=(op,data={},signal=life.signal)=>$fetch("/user/rooms",{
    baseURL,method:"POST",retry:0,timeout:15000,signal,
    headers:{Authorization:"Bearer "+auth.token},
    body:{code:room.value?.code||code.value.trim().toUpperCase(),round:room.value?.round,...data,op}
  }).then(r=>r.data)
  function tick(){clock.value=performance.now()+offset}
  function apply(next){
    const old=room.value
    if(disposed || old && (old.code!==next.code||next.revision<old.revision))return
    if(old&&next.revision>old.revision){
      const added=next.players.find(p=>!old.players.some(o=>o.id===p.id))
      const gone=old.players.find(p=>!next.players.some(o=>o.id===p.id&&!o.left)&&!p.left)
      const changed=next.players.find(p=>old.players.some(o=>o.id===p.id&&o.ready!==p.ready))
      notice.value=next.round!==old.round?"Babak diperbarui. Periksa pengaturan lagi.":
        old.host!==next.host?"Host berganti.":added?added.name+" bergabung.":gone?gone.name+" keluar.":
        changed?changed.name+(changed.ready?" sudah siap.":" belum siap."):""
    }
    if(next.server>=sample){
      sample=next.server
      offset=sample-performance.now()
      tick()
    }
    if(reconnect.value)error.value=""
    if(next.phase==="play" && !next.cards && old?.round===next.round && old.cards){
      next.cards=old.cards
    }
    room.value=next
    reconnect.value=false
  }
  function stop(){
    controller?.abort()
    if(retryTimer){clearTimeout(retryTimer.id);retryTimer.resolve();retryTimer=null}
  }
  function reset(msg=""){
    stop()
    room.value=null
    code.value=""
    error.value=msg
    notice.value=""
    reconnect.value=false
    void router.replace({path:"/play",query:{mode:route.query.mode}})
    void load()
  }
  function failed(e){
    const status=e.response?.status
    const msg=e.data?.message || "Koneksi terputus. Periksa kembali status ruang."
    if(room.value&&([404,410].includes(status)||status===403&&e.data?.message?.includes('anggota')))reset(msg)
    else error.value=msg
    return status
  }
  async function follow(){
    stop()
    controller=new AbortController()
    const signal=controller.signal
    let backoff=700
    while(room.value&&!signal.aborted&&!disposed){
      try{
        const next=await send("watch",{revision:room.value.revision,compact:true,deckRound:room.value.cards?room.value.round:undefined,countdown:room.value.phase==="play"&&!room.value.cards},signal)
        if(signal.aborted)return
        if(next.unchanged){
          if(room.value?.revision===next.revision)apply({...room.value,server:next.server})
        }else apply(next)
        backoff=700
      }catch(e){
        if(signal.aborted||disposed)return
        if([401,403,404,410].includes(e.response?.status)){reset(e.data?.message||'Sesi ruang berakhir.');return}
        reconnect.value=true
        await new Promise(resolve=>{retryTimer={id:setTimeout(resolve,backoff),resolve}})
        backoff=Math.min(7000,backoff*2)
      }
    }
  }
  async function load(){
    try{catalog.value=await send("catalog")}catch(e){failed(e)}
  }
  async function act(op,extra={}){
    if(busy.value||disposed)return
    busy.value=true
    error.value=""
    notice.value=""
    const before=room.value?.code
    if(op==="create"){
      nonce||=crypto.randomUUID()
      Object.assign(extra,{nonce,invite:route.query.invite,previous:route.query.previous})
    }
    try{
      const data=await send(op,extra)
      if(disposed||room.value?.code!==before)return
      if(data.left){reset();return true}
      apply(data)
      if(!before){
        nonce=null
        code.value=data.code
        await router.replace({path:"/play",query:{room:data.code}})
        void follow()
      }
      return true
    }catch(e){
      if(disposed)return
      const status=failed(e)
      if(room.value&&(!status||status===409||status===403)){
        try{apply(await send("view"))}catch{reconnect.value=true}
      }
    }finally{busy.value=false}
  }
  function resume(){
    if(!document.hidden&&room.value)void act("view")
  }
  function offline(){if(room.value)reconnect.value=true}
  onMounted(async()=>{
    if(Number(auth.user?.role)!==2)return navigateTo("/dashboard")
    ticker=setInterval(tick,200)
    window.addEventListener("online",resume,{signal:life.signal})
    window.addEventListener("offline",offline,{signal:life.signal})
    document.addEventListener("visibilitychange",resume,{signal:life.signal})
    if(code.value)await act("join")
    await load()
  })
  onUnmounted(()=>{disposed=true;stop();life.abort();clearInterval(ticker)})
  return {catalog,room,code,clock,host,mine,phase,error,notice,reconnect,busy,act,load}
}
