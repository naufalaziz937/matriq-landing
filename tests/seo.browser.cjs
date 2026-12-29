const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://localhost:34217'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BRAVE_PATH||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'})
 try {
  for(const [width,scheme] of [[375,'dark'],[768,'light'],[1366,'light']]){
   const page=await browser.newPage({viewport:{width,height:860},colorScheme:scheme,reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.addInitScript(()=>{
    window.cls=0
    new PerformanceObserver(entries=>{for(const entry of entries.getEntries())if(!entry.hadRecentInput)window.cls+=entry.value}).observe({type:'layout-shift',buffered:true})
    new PerformanceObserver(entries=>{window.lcp=entries.getEntries().at(-1).startTime}).observe({type:'largest-contentful-paint',buffered:true})
   })
   for(const path of ['/','/','/materi-utbk','/quiz-kilat','/ptn','/ptn/jenis-institut','/ptn/universitas-indonesia','/materi-utbk/pengetahuan-kuantitatif','/bank-soal','/kamus-utbk','/bank-rumus','/panduan-belajar']){
    const res=await page.goto(base+path,{waitUntil:'load'})
    assert.equal(res.status(),200,path)
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(150)
    const info=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelectorAll('h1').length,Array.from(document.images).every(i=>i.naturalWidth>0||(!i.complete&&i.loading==='lazy'&&i.getBoundingClientRect().top>=innerHeight)),window.cls,Math.round(window.lcp||0),Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)])
    assert.deepEqual(info.slice(0,3),[0,1,true],path+' '+width+' '+info)
    assert(info[3]<=0.1,'CLS '+path+' '+info[3])
    if(path==='/'){
     console.log(width,scheme,'CLS LCP DCL',info.slice(3))
     if(process.env.SEO_SHOTS)await page.screenshot({path:'.artifacts/seo-'+width+'.png'})
     await page.keyboard.press('Tab')
     assert.equal(await page.evaluate(()=>document.activeElement.className),'skip')
     const toggle=page.locator('#mode')
     await toggle.click()
     await toggle.click()
     assert.equal(await toggle.getAttribute('aria-pressed'),String(scheme==='dark'))
    }
    if(path==='/quiz-kilat'){
      await page.locator('summary').first().focus()
      await page.keyboard.press('Enter')
      assert(await page.locator('details[open]').count())
    }
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  // A late Jakarta font must not reflow the province links on small screens.
  const cold=await browser.newPage({viewport:{width:375,height:860}})
  let requested=false
  await cold.route('**/*.woff2',async route=>{
    requested=true
    await new Promise(resolve=>setTimeout(resolve,650))
    await route.continue()
  })
  await cold.addInitScript(()=>{
    window.cls=0
    new PerformanceObserver(list=>{
      for(const shift of list.getEntries())if(!shift.hadRecentInput)window.cls+=shift.value
    }).observe({type:'layout-shift',buffered:true})
  })
  await cold.goto(base+'/ptn/jenis-institut')
  await cold.evaluate(()=>document.fonts.ready)
  await cold.waitForTimeout(300)
  const cls=await cold.evaluate(()=>window.cls)
  assert(requested&&cls<=0.1,'Delayed font CLS '+cls)
  console.log('PASS delayed font CLS',cls)
  await cold.close()
  console.log('PASS public rendering, keyboard, layout, themes, cold/warm')
 } finally {await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
