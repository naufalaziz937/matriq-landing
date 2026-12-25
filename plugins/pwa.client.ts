export default defineNuxtPlugin(() => {
  const offline = ref(!navigator.onLine)
  window.addEventListener("beforeinstallprompt", event => event.preventDefault())
  window.addEventListener("offline", () => { offline.value=true })
  window.addEventListener("online", () => { offline.value=false })
  // Let the browser activate the worker once all tabs using the old build close.
  if(!import.meta.dev && "serviceWorker" in navigator){
    navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(reg=>{
      let checked = Date.now()
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && navigator.onLine && Date.now()-checked > 3600000) {
          checked=Date.now()
          void reg.update().catch(()=>{})
        }
      })
    }).catch(()=>{})
  }
  return {provide:{matriqPwa:reactive({offline})}}
})
