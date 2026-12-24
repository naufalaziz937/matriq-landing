interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<unknown>
}
export default defineNuxtPlugin(() => {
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
    if(!waiting.value) return
    navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true})
    waiting.value.postMessage("activate")
  }
  if(!import.meta.dev && "serviceWorker" in navigator){
    navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(reg=>{
      const check=()=>{
        if(reg.waiting && navigator.serviceWorker.controller) waiting.value=reg.waiting
      }
      const watchInstall=()=>{
        reg.installing?.addEventListener("statechange",check)
      }
      check()
      watchInstall()
      reg.addEventListener("updatefound",watchInstall)
    }).catch(()=>{})
  }
  return {provide:{matriqPwa:reactive({prompt,offline,standalone,waiting,install,update})}}
})
