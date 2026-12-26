import { rustHost } from '../../utils/rustDeployment.mjs'
// Keep Strict refresh cookies first-party and the upstream fixed.
export default defineEventHandler(event => {
  const config = useRuntimeConfig(event)
  const host = getRequestHeader(event, 'host')
  const local = String(config.rustPreview) === 'true' && config.public.apiBase === '/api'
    && host === 'localhost:3000'
  const deployed = config.public.rustBranchPreview && rustHost(host)
  if (!local && !deployed) {
    throw createError({ statusCode: 404 })
  }

  const { pathname, search } = getRequestURL(event)
  if (!pathname.startsWith('/api/')) throw createError({ statusCode: 400 })

  const headers = new Headers()
  for (const name of ['content-type', 'authorization', 'origin', 'x-matriq-csrf', 'accept']) {
    const value = getRequestHeader(event, name)
    if (value) headers.set(name, value)
  }
  const refresh = getCookie(event, 'matriq_refresh')
  if (pathname.startsWith('/api/auth/') && refresh && /^[a-f0-9]{64}$/.test(refresh)) {
    headers.set('cookie', 'matriq_refresh=' + refresh)
  }

  return sendProxy(event, 'https://matriq-rust-api.onrender.com' + pathname + search, {
    fetchOptions: {
      headers,
      method: event.method,
      redirect: 'error',
      signal: AbortSignal.timeout(90000),
      ...(['POST', 'PUT', 'PATCH', 'DELETE'].includes(event.method)
        ? { body: getRequestWebStream(event), duplex: 'half' as const }
        : {}),
    },
  })
})
