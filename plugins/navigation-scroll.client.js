// Preserve Nuxt's page-ready timing. Filters leave scroll alone and history wins over anchors.
export default defineNuxtPlugin(app => {
  const router = useRouter()
  app.hook('app:mounted', () => {
    const original = router.options.scrollBehavior
    let pending
    function cancel() { pending?.abort() }
    router.beforeEach(cancel)
    router.options.scrollBehavior = async (to, from, saved) => {
      // Closing a disclosure clears the fragment, but should keep the reader in place.
      if (!saved && to.path === from.path && !to.hash) return false
      const result = await original?.(to, from, saved)
      if (router.currentRoute.value.fullPath !== to.fullPath) return false
      if (!saved && !to.hash) return result
      const root = document.documentElement
      let id = to.hash.slice(1)
      try { id = decodeURIComponent(id) } catch { /* literal hash */ }
      function position() {
        if (saved) {
          if (root.scrollHeight - root.clientHeight < saved.top - 1) return
          window.scrollTo({...saved, behavior:'instant'})
        } else {
          const target = document.getElementById(id)
          if (!target) return
          scrollToContent(target)
        }
        return true
      }
      if (position()) return false
      // Restore deep links once async content replaces its skeleton. User input cancels the retry.
      const controller = pending = new AbortController()
      const {signal} = controller
      const observer = new ResizeObserver(() => { if (position()) controller.abort() })
      observer.observe(document.body)
      const timeout = setTimeout(() => controller.abort(), 4000)
      for (const event of ['wheel','touchstart','pointerdown','keydown']) {
        window.addEventListener(event,cancel,{signal,passive:true})
      }
      signal.addEventListener('abort', () => {
        observer.disconnect()
        clearTimeout(timeout)
        pending = undefined
      })
      return saved ? {...saved,behavior:'instant'} : false
    }
  })
})
