import { pages, render, robots, sitemap, origin } from '../../seo/site.mjs'

export default defineEventHandler(event => {
  const { pathname, search } = getRequestURL(event)
  const host = getRequestHeader(event, 'host')?.toLowerCase()
  const config = useRuntimeConfig(event)
  const production = 'https://' + host === origin && config.public.searchProduction === true
  const read = ['GET','HEAD'].includes(event.method)
  if (read && (pathname === '/robots.txt' || pathname === '/sitemap.xml')) {
    const xml = pathname === '/sitemap.xml'
    setHeader(event, 'Content-Type', (xml ? 'application/xml' : 'text/plain') + '; charset=utf-8')
    return xml ? sitemap : robots
  }
  const path = pathname.replace(/\/+$/, '') || '/'
  const page = pages.get(path)
  if (page && read) {
    if (pathname !== path || host === 'matriq-utbk.vercel.app') {
      return sendRedirect(event, (host === 'matriq-utbk.vercel.app' ? origin : '') + path + search, 308)
    }
    setHeader(event, 'Content-Type', 'text/html; charset=utf-8')
    if (production) setHeader(event, 'Vercel-CDN-Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=60')
    else setHeader(event, 'X-Robots-Tag', 'noindex, follow')
    return render(page, production, {
      googleSiteVerification: config.googleSiteVerification,
      bingSiteVerification: config.bingSiteVerification
    })
  }
  if (pathname.startsWith('/api/') || (!pathname.startsWith('/_nuxt/') && !pathname.match(/\.(?:png|ico|svg|webp|woff2|css|js)$/i))) {
    setHeader(event, 'X-Robots-Tag', 'noindex, noarchive')
  }
})
