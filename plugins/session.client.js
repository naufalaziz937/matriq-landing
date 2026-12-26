import { claims } from '~/utils/sessionIdentity'
import { useAuthStore } from '~/stores/api/auth'

// Nuxt $fetch and binary downloads share the same browser transport.
export default defineNuxtPlugin((nuxt) => {
  const auth = useAuthStore(nuxt.$pinia)
  const stores = new Set()
  nuxt.$pinia.use(({store, options}) => {
    if (options.state && store.$id !== 'auth') stores.add(store)
  })
  let lifetime = new AbortController()
  watch(() => auth.loggingOut, active => {
    if (active) {
      lifetime.abort()
      return
    }
    for (const store of stores) store.$reset()
    lifetime = new AbortController()
  }, {flush:'sync'})
  const api = new URL(useRuntimeConfig().public.apiBase, location.origin).href
  const send = window.fetch.bind(window)
  let refreshing
  const locked = task => navigator.locks
    ? navigator.locks.request('matriq-session', task)
    : task()

  function expire(token) {
    if (auth.loggingOut) return
    if (localStorage.getItem('token') !== token) return
    auth.clearSession()
    if (!['/login', '/register', '/about'].includes(location.pathname)) {
      void nuxt.$router.replace('/login')
    }
  }

  async function rotate(token) {
    if (refreshing) return refreshing
    refreshing = locked(async () => {
      const current = localStorage.getItem('token')
      if (!current || !claims(current)?.sid || claims(current).sid !== claims(token)?.sid) return null
      if (current !== token) return current
      const response = await send(api + '/auth/refresh', {
        method: 'POST', credentials: 'include', headers: { 'X-Matriq-CSRF': '1' },
      })
      if (response.status === 401) {
        expire(token)
        return null
      }
      if (!response.ok) throw new Error('Gagal memperbarui sesi')
      const { data } = await response.json()
      if (localStorage.getItem('token') !== token || claims(data.token)?.sid !== claims(token)?.sid) return null
      auth.saveAuth(data)
      return data.token
    }).finally(() => { refreshing = null })
    return refreshing
  }

  window.fetch = async (request, options = {}) => {
    const url = new URL(request instanceof Request ? request.url : request, location.href)
    if (!url.href.startsWith(api + '/')) return send(request, options)
    const headers = new Headers(options.headers || (request instanceof Request ? request.headers : undefined))
    const value = headers.get('Authorization')
    if (!value?.startsWith('Bearer ')) return send(request, options)
    const session = lifetime.signal
    // Defer cancellation handlers until the protected view has unmounted.
    const discard = async () => {
      if (auth.loggingOut) await new Promise(resolve => {
        const stop = watch(() => auth.loggingOut, active => {
          if (!active) { stop(); resolve() }
        }, {flush:'post'})
      })
      throw new DOMException('Sesi ditutup', 'AbortError')
    }
    if (session.aborted) return discard()
    let token = value.slice(7)
    const decoded = claims(token)
    if (decoded?.sid && decoded.exp * 1000 <= Date.now() + 30000) {
      token = await rotate(token)
      if (session.aborted) return discard()
      if (!token) throw new Error('Sesi sudah berakhir')
      headers.set('Authorization', 'Bearer ' + token)
    }
    const caller = options.signal || (request instanceof Request && request.signal)
    const signal = caller ? AbortSignal.any([session,caller]) : session
    let response
    try {
      response = await send(request, { ...options, headers, signal })
    } catch (error) {
      if (session.aborted) return discard()
      throw error
    }
    if (session.aborted) return discard()
    if (response.status === 401 && decoded?.sid) expire(token)
    return response
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== 'token' || event.newValue === auth.token) return
    if (!event.newValue || claims(event.newValue)?.sid !== claims(auth.token)?.sid) {
      location.reload()
    } else {
      auth.token = event.newValue
    }
  })
})
