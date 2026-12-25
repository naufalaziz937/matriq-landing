export default defineNuxtPlugin(() => {
  const route = useRoute()
  const protectedSession = computed(() => /^\/(quiz|practice\/session|tryout-recap\/online|play|classrooms?|matches|exam)(\/|$)/.test(route.path))
  const waiting = shallowRef<ServiceWorker | null>(null)
  const offline = ref(!navigator.onLine)
  window.addEventListener("beforeinstallprompt", event => event.preventDefault())
  window.addEventListener("offline", () => { offline.value=true })
  window.addEventListener("online", () => { offline.value=false })
  function update(){
    if(!waiting.value || protectedSession.value || offline.value) return
    navigator.serviceWorker.addEventListener("controllerchange",()=>{
      if (!protectedSession.value && navigator.onLine) location.reload()
    },{once:true})
    waiting.value.postMessage("activate")
  }
  if(!import.meta.dev && "serviceWorker" in navigator){
    navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(reg=>{
      const check=()=>{
        waiting.value=navigator.serviceWorker.controller ? reg.waiting : null
      }
      const watchInstall=()=>{
        reg.installing?.addEventListener("statechange",check)
      }
      check()
      watchInstall()
      reg.addEventListener("updatefound",watchInstall)
      navigator.serviceWorker.addEventListener("controllerchange", check)
      let checked = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine && Date.now()-checked > 3600000) {
          checked=Date.now()
          void reg.update().catch(()=>{})
        }
      })
    }).catch(()=>{})
  }
  return {provide:{matriqPwa:reactive({offline,waiting,update,protectedSession})}}
})
