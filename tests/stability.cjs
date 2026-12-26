const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const {base,login}=require('./community.cjs'),fs=require('node:fs')
const phase=process.argv[2],out=[]
if(!/^[a-z0-9-]+$/i.test(phase||''))throw Error('Provide a benchmark name')
fs.mkdirSync('.artifacts/lab',{recursive:true})
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const role of ['guest','siswa','admin','tutor']){
 const p=role==='guest'?await b.newPage():await login(b,role,1440)
 if(role!=='guest')await p.locator('main').first().waitFor()
 await p.unrouteAll({behavior:'wait'})
 p.setDefaultTimeout(18000)
 await p.addInitScript(()=>{
 window.v={lcp:0,cls:0,interaction:0}
 for(const type of ['largest-contentful-paint','layout-shift','event'])new PerformanceObserver(list=>{for(const e of list.getEntries()){
 if(type==='largest-contentful-paint')v.lcp=Math.round(e.startTime)
 if(type==='layout-shift'&&!e.hadRecentInput)v.cls+=e.value
 if(e.interactionId)v.interaction=Math.max(v.interaction,e.duration)
 }}).observe({type,buffered:true,durationThreshold:16})
 })
 const c=await p.context().newCDPSession(p)
 await c.send('Network.enable')
 await c.send('Network.setBypassServiceWorker',{bypass:true})
 for(const width of [1440,390]){
 const mobile=width===390
 await p.setViewportSize({width,height:900})
 await c.send('Network.emulateNetworkConditions',{offline:false,latency:mobile?75:30,downloadThroughput:mobile?1000000:3750000,uploadThroughput:500000})
 await c.send('Emulation.setCPUThrottlingRate',{rate:mobile?2:1})
 for(const route of ({guest:'login register',siswa:'dashboard quiz practice tools tryout-recap play friends profile classroom',admin:'dashboard question-bank',tutor:'dashboard'})[role].split(' ')){
 await c.send('Network.clearBrowserCache')
 for(const cold of [true,false]){
 const api=[]
 const listen=r=>{if(r.url().includes('8001/api/'))api.push(new URL(r.url()).pathname.slice(5))}
 p.on('response',listen)
 try{
 const selector=role==='guest'?'input[type=email]':route==='dashboard'&&role==='siswa'?'[data-purpose="primary-content-column"]':route==='quiz'?'.shelf article':route==='question-bank'?'main tbody tr,main article':route==='friends'?'main input,main button':route==='profile'?'main h1':'main h1,main h2'
 await p.goto(base+'/'+route,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(sel=>[...document.querySelectorAll(sel)].some(x=>x.offsetWidth>0),selector,{timeout:7500})
 const ready=Math.round(await p.evaluate(()=>performance.now()))
 await p.waitForTimeout(560)
 await p.keyboard.press("Tab")
 await p.waitForTimeout(140)
 const m=await p.evaluate(()=>{let res=performance.getEntriesByType('resource')
 return {...window.v,js:res.filter(r=>/\.js$/.test(r.name)).reduce((s,r)=>s+r.transferSize,0),net:Math.round(performance.getEntriesByType('navigation')[0].responseStart),top:res.sort((a,b)=>b.transferSize-a.transferSize).slice(0,4).map(r=>[new URL(r.name).pathname.split('/').pop(),r.transferSize])}})
 out.push({role,route,width,cold,ready,...m,api})
 }catch(e){console.log('CHECK',role,route,width,cold,new URL(p.url()).pathname);out.push({role,route,width,cold,failed:true,api})}
 p.off('response',listen)
 fs.writeFileSync('.artifacts/lab/'+phase+'-routes.json',JSON.stringify(out))
 }
 }
 console.log(role,width,out.length)
 }
 await p.close()
 }
 if(out.some(x=>x.failed))process.exitCode=1
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.message.slice(0,240));process.exitCode=1})
