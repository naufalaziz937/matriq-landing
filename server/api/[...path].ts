// Only a localhost preview may opt in. Keep Strict refresh cookies first-party.
export default defineEventHandler(event => {
  const config = useRuntimeConfig(event)
  if (String(config.rustPreview) !== 'true' || config.public.apiBase !== '/api'
      || getRequestHeader(event, 'host') !== 'localhost:3000') {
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
