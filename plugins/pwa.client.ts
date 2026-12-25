interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<unknown>
}
export default defineNuxtPlugin(() => {
  const route = useRoute()
  const protectedSession = computed(() => /^\/(quiz|practice\/session|tryout-recap\/online|play|classrooms?|matches|exam)(\/|$)/.test(route.path))
  const prompt = shallowRef<InstallEvent | null>(null), waiting = shallowRef<ServiceWorker | null>(null)
  const offline = ref(!navigator.onLine), standalone = ref(matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && !!navigator.standalone))
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); prompt.value=e as InstallEvent })
  window.addEventListener("appinstalled", () => { standalone.value=true; prompt.value=null })
  window.addEventListener("offline", () => { offline.value=true })
  window.addEventListener("online", () => { offline.value=false })
  async function install(){
    const e=prompt.value
    if(!e) return
    prompt.value=null
    await e.prompt()
    await e.userChoice
  }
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
  return {provide:{matriqPwa:reactive({prompt,offline,standalone,waiting,install,update,protectedSession})}}
})
