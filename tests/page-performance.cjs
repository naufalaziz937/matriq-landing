const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const password=process.env.MATRIQ_TEST_PASSWORD
const assert=require('node:assert/strict')
const origin='http://localhost:3000'
const pages={siswa:'dashboard profile study-plan roadmap tryout-recap tryout-recap/create tryout-recap/online analytics achievements practice practice/start?subtest=PK',admin:'dashboard users campuses reports settings moderation question-bank student-progress tryout-recap tryout-recap/online analytics',tutor:'dashboard profile my-questions my-moderation student-insights tutor-analytics'}
;(async()=>{
 assert(password)
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--host-resolver-rules=MAP localhost 127.0.0.1']})
 try{
 for(const [role,paths] of Object.entries(pages)){
 const p=await browser.newPage()
 await p.route('**/*',r=>{
 const url=new URL(r.request().url())
 if(url.origin==='http://localhost:8001')return r.continue({url:'http://localhost:18102'+url.pathname+url.search})
 return url.origin===origin?r.continue():r.abort()
 })
 await p.addInitScript(()=>{
 window.vitals={lcp:0,cls:0}
 new PerformanceObserver(list=>{for(const e of list.getEntries())window.vitals.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true})
 new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.vitals.cls+=e.value}).observe({type:'layout-shift',buffered:true})
 const watch=new MutationObserver(()=>{if(document.querySelector('#__nuxt')?.__vue_app__){window.vitals.mount=performance.now();watch.disconnect()}})
 watch.observe(document,{childList:true,subtree:true})
 })
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Performance.enable')
 const perf=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]))
 let api=[]
 p.on('requestfinished',req=>{
  if(new URL(req.url()).pathname.startsWith('/api/')&&req.method()!=='OPTIONS')api.push([new URL(req.url()).pathname,Math.round(req.timing().responseEnd),Math.round(req.timing().startTime)])
 })
 const errors=[]
 p.on('pageerror',e=>errors.push(e.name))
 p.on('response',r=>{if(r.status()>=400 && r.url().includes('/api/'))errors.push([new URL(r.url()).pathname,r.status()])})
 async function measure(path){
 api=[]

 await p.goto(origin+'/'+path,{waitUntil:'networkidle',timeout:45000})
 assert.equal(new URL(p.url()).pathname,'/'+path.split('?')[0])
 const after=await perf()
 const result=await p.evaluate(()=>{
 const entries=performance.getEntriesByType('resource')
 const nav=performance.getEntriesByType('navigation')[0]
 const end=Math.max(nav.loadEventEnd,...entries.filter(e=>e.name.includes('/api/')).map(e=>e.responseEnd))
 return {start:performance.timeOrigin,...window.vitals,ttfb:nav.responseStart,load:nav.loadEventEnd,end,js:entries.filter(e=>/\.js($|\?)/.test(e.name)).reduce((n,e)=>n+e.decodedBodySize,0)/1024,waterfall:entries.filter(e=>e.name.includes('/api/')).map(e=>[new URL(e.name).pathname,Math.round(e.startTime),Math.round(e.responseEnd)])}
 })
 assert.deepEqual(errors,[])
 assert.equal(api.filter(([name])=>name==='/api/auth/me').length,path==='login'?0:1,path)
 console.log(JSON.stringify({role,path,...result,cpu:(after.TaskDuration)*1000,heap:after.JSHeapUsedSize/1048576,api:api.map(([path,ms,start])=>[path,ms,Math.round(start-result.start)])}))
 }
 await measure('login')
 await p.locator('[type=email]').fill(role+'@example.test')
 await p.locator('[type=password]').fill(password)
 await p.locator('button[type=submit]').click()
 await p.waitForURL('**/dashboard',{timeout:10000})
 for(const path of paths.split(' '))await measure(path)
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
