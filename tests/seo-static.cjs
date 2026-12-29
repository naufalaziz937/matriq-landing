// Crawl like a browser without hydration. Abort any request to a remote API.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')

async function crawl(base) {
  const { pages, origin } = await import('../seo/site.mjs')
  const browser = await chromium.launch({
    executablePath:process.env.BRAVE_PATH || 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
  })
  try {
    const requests=[]
    const context=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'})
    await context.route('**/*', route=>{
      const url=new URL(route.request().url())
      if(url.origin!==base || url.pathname.startsWith('/api/')){
        requests.push(url.pathname)
        return route.abort()
      }
      return route.continue()
    })
    for(const width of [360,1366]){
      const queue=[...pages.keys()]
      await Promise.all([1,2].map(async()=>{
        const page=await context.newPage()
        await page.setViewportSize({width,height:820})
        while(queue.length){
          const path=queue.shift()
          const response=await page.goto(base+path,{waitUntil:'load'})
          assert.equal(response.status(),200,path)
          const details=await page.evaluate(async()=>{
            await document.fonts.ready
            return [
              document.querySelector('link[rel=canonical]')?.href,
              document.querySelectorAll('main h1').length,
              document.documentElement.scrollWidth-innerWidth,
              document.querySelector('main')?.innerText.trim().length>120
            ]
          })
          assert.deepEqual(details,[origin+path,1,0,true],path+' at '+width+'px '+details)
        }
        await page.close()
      }))
      console.log('PASS without JS',width,pages.size)
    }
    assert.deepEqual(requests,[])
  } finally { await browser.close() }
}
crawl(process.argv[2] || 'http://127.0.0.1:34218').catch(error=>{console.error(error);process.exitCode=1})
