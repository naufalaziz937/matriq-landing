import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { createHash } from 'node:crypto'
import { pages, render, sitemap, origin, robots } from '../seo/site.mjs'
import learn from '../seo/learn.mjs'
import campuses from '../seo/campuses.mjs'

const google = '/google4d62592fd84e9b77.html'
const verification = read('public'+google)
assert.equal(createHash('sha256').update(verification).digest('hex'),'2a943591d5805f2685b4c67964bbca9976775207fa641d23fa2aa70a7c629587')
const ownership = {
  googleSiteVerification: process.env.NUXT_GOOGLE_SITE_VERIFICATION,
  bingSiteVerification: process.env.NUXT_BING_SITE_VERIFICATION
}
const root = pages.get('/')
const verificationPattern = /name="(?:google-site-verification|msvalidate\.01)"/g
for(const html of [render(root,false,ownership),render(pages.get('/bank-soal'),true,ownership),
  render(root,true,{googleSiteVerification:'<meta>',bingSiteVerification:'" onload="'})]){
  assert.doesNotMatch(html,verificationPattern)
}
const tagCount=Object.values(ownership).filter(Boolean).length
assert.equal(render(root,true,ownership).match(verificationPattern)?.length||0,tagCount)
const og = read('public/matriq-og.png')
assert.deepEqual([og.readUInt32BE(16),og.readUInt32BE(20)],[1200,630])
assert(og.length<400000)
assert.equal(pages.size,learn.length+campuses.length+2)
assert.deepEqual(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]),Array.from(pages.keys(),path=>origin+path))
assert(robots.includes('Sitemap: '+origin+'/sitemap.xml')&&!/disallow:/i.test(robots))
const assets = new Set(['/mascot/duduk-bg-320.webp','/favicon.ico','/favicon.svg','/icon-192.png','/matriq-og.png','/manifest.webmanifest',google])
const links = new Map(), titles = new Set(), descriptions = new Set()
for (const [path,page] of pages) {
  const html = render(page,true)
  assert(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(path),path)
  assert(!/^\/(admin|profile|users|api|dashboard|settings|login|register|classroom|inbox|history|quiz$)/.test(path))
  assert(html.includes('<html lang="id-ID">')&&html.includes('content="index,follow')&&!html.includes('noindex')&&!html.includes('undefined'),path)
  assert(render(page,false).includes('noindex,follow'))
  assert(!/<h[34]>/.test(html.split('<h2')[0]),path)
  assert.equal(html.match(/<h1>/g)?.length,1,path)
  assert(html.includes('rel="canonical" href="'+origin+path+'"'))
  for(const key of ['og:title','og:description','og:image','og:url','twitter:card','twitter:image','description']) assert(html.includes('"'+key+'" content="'),key)
  for(const [value,set] of [[page.title,titles],[page.description,descriptions]]) {
    assert(value.trim()&&!set.has(value),value)
    set.add(value)
  }
  const graph=JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1])['@graph']
  assert.equal(html.match(/rel="canonical"/g)?.length,1)
  assert(html.includes('property="og:site_name" content="Matriq"'))
  const sites=graph.filter(x=>x['@type']==='WebSite')
  assert.equal(sites.length,path==='/'?1:0)
  if(path==='/'){
    const site=sites[0]
    assert.equal(site.name,'Matriq')
    assert.equal(site.alternateName,'Matriq Edu')
    assert.equal(site['@id'],origin+'/#website')
    assert.equal(site.url,origin+'/')
    const org=graph.find(x=>x['@id']===site.publisher['@id'])
    assert.equal(graph.filter(x=>x['@type']==='Organization').length,1)
    assert.equal(org['@type'],'Organization')
    assert.equal(org.url,site.url)
    assert.equal(org.name,site.name)
    assert.equal(org.alternateName,site.alternateName)
    assert.equal(org.logo,origin+'/icon-512.png')
    assert.match(html,/<h1>[^]*?di Matriq<\/h1>/)
    assert(html.includes('class="label">Matriq Edu'))
    assert(html.includes('name="application-name" content="Matriq"'))
    assert(html.includes('rel="icon" href="/favicon.svg"'))
    for(const size of [192,512]){
      const icon=read('public/icon-'+size+'.png')
      assert.deepEqual([icon.readUInt32BE(16),icon.readUInt32BE(20)],[size,size])
    }
    assets.add(new URL(org.logo).pathname)
    assert.equal(JSON.parse(read('public/manifest.webmanifest')).name,site.name)
  }
  assert(graph.every(x=>x['@type']))
  if(path!=='/')assert.equal(graph[0].itemListElement.at(-1).item,origin+path)
  if(path.startsWith('/ptn/')&&!path.startsWith('/ptn/jenis-'))assert.equal(graph[1]['@type'],'CollegeOrUniversity')
  assert(Buffer.byteLength(html)<125000,path)
  if(path.startsWith('/materi-utbk/'))assert(html.includes('id="latihan"')&&html.includes('Kesalahan yang sering terjadi'))
  if(path==='/ptn')assert.equal(new Set(Array.from(html.matchAll(/src="(\/ptn-logos\/[^"]+)"/g),m=>m[1])).size,JSON.parse(read('seo/campuses.json')).length)
  if(path==='/ptn')assert(!/<img class="ptn-logo" src="(?!\/ptn-logos\/s\/)/.test(html))
  if(path==='/kamus-utbk')assert.equal(html.match(/<dfn>/g)?.length,12)
  assert(!/<img (?![^>]*alt=)/.test(html))
  for(const [,src] of html.matchAll(/(?:src|href)="(\/[^"]+\.[a-z0-9]+)"/g))assets.add(src)
  const outgoing = new Set()
  for(const [,url] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    if (/^https?:\/\//.test(url))continue
    const [to,hash]=url.split('#')
    if(['/login','/register'].includes(to))continue
    const target=to||path
    assert(pages.has(target),path+' -> '+url)
    if(hash)assert(render(pages.get(target),true).includes('id="'+hash+'"'),hash)
    outgoing.add(target)
  }
  links.set(path,outgoing)
}
const seen=new Set(['/'])
for(const p of seen)for(const dest of links.get(p))seen.add(dest)
assert.equal(seen.size,pages.size)
for(const file of assets)assert(read('public'+file).length>0,file)
console.log('PASS metadata, JSON-LD, sitemap, links, assets, budget and verification',seen.size)
const base=process.argv[2]
if(base){
  const request=async path=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(30000)})
  const files=[...assets,'/robots.txt','/sitemap.xml','/matriq-vitals.js']
  await Promise.all(Array.from({length:4},async()=>{
   while(files.length){
    const path=files.shift()
    const res=await request(path)
    assert.equal(res.status,200,path)
    const body=Buffer.from(await res.arrayBuffer())
    if(path===google)assert(body.equals(verification))
    if(path==='/robots.txt')assert.equal(body.toString().trim(),robots.trim())
    if(path==='/sitemap.xml')assert.equal(body.toString().trim(),sitemap.trim())
    if(/\.(png|svg|ico|webp)$/.test(path))assert(res.headers.get('content-type').startsWith('image/'),path)
  }
  }))
  const queue=Array.from(seen)
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length){
      const path=queue.shift(),res=await request(path)
      assert.equal(res.status,200,path)
      const html=await res.text()
      const entry=pages.get(path)
      const expected=render(entry,base===origin)
      for(const pattern of [/<title>.*?<\/title>/,/<meta name="description"[^>]*>/,/<meta property="og:url"[^>]*>/,/<script type="application\/ld\+json">[^<]+/]){
        assert.equal(html.match(pattern)?.[0],expected.match(pattern)?.[0],path)
      }
      assert(html.includes('<main id="isi">')&&!html.includes('id="__nuxt"'),path)
      assert(html.includes('rel="canonical" href="'+origin+path+'"')&&html.includes('<h1>'),path)
      assert.equal(/noindex/i.test((res.headers.get('x-robots-tag')||'')+html),base!==origin,path)
    }
  }))
  for(const path of ['/profile','/dashboard','/login','/register','/classroom','/users','/settings','/inbox','/student-progress','/reports','/api/profile']){
    const res=await request(path)
    assert(res.headers.get('x-robots-tag')?.includes('noindex'),path)
  }
  for(const path of ['/tidak-ada-matriq','/ptn/tidak-ada','/materi-utbk/tidak-ada'])assert.equal((await request(path)).status,404,path)
  assert.equal((await request('/bank-soal/')).status,308)
  console.log('PASS HTTP',base,seen.size)
}
