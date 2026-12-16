const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const password=process.env.MATRIQ_TEST_PASSWORD
assert(password)
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 for(const name of ['siswa','admin','tutor']){
 const page=await browser.newPage()
 const requests=[]
 page.on('response',r=>{if(r.url().includes('/api/'))requests.push([new URL(r.url()).pathname,r.status()])})
 await page.route('**/*',r=>['http://localhost:3000','http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 try{
 await page.goto('http://localhost:3000/login',{waitUntil:'networkidle'})
 await page.locator('input[type=email]').fill(name+'@example.test')
 await page.locator('input[type=password]').fill(password)
 await page.locator('button[type=submit]').click()
 await page.waitForURL('**/dashboard',{timeout:12000})
 await page.waitForLoadState('networkidle')
 await page.reload({waitUntil:'networkidle'})
 assert(requests.some(([path,s])=>path==='/api/auth/me'&&s===200))
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.user).email),name+'@example.test')
 }finally{console.log(name,requests);await page.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
