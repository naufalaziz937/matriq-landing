const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base='http://localhost:3000'
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const page=await browser.newPage()
    const posts=[]
    page.on('request',r=>{if(r.url().includes('/api/auth/google/')&&r.method()==='POST')posts.push(new URL(r.url()).pathname)})
    await page.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
    for(const path of ['/register','/login']){
      const [settings]=await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/settings/public')),page.goto(base+path,{waitUntil:'networkidle'})])
      const enabled=(await settings.json()).data.google_enabled
      assert.equal(typeof enabled,'boolean')
      assert.equal(await page.getByText('Lanjutkan dengan Google').isVisible(),enabled)
      assert(await page.locator('button[type=submit]').isVisible())
    }
    await page.goto(base+'/login?error=access_denied',{waitUntil:'networkidle'})
    await page.getByText('Login Google dibatalkan atau tidak lengkap.').waitFor()
    assert.equal(page.url(),base+'/login')
    assert.equal(await page.evaluate(()=>localStorage.getItem('token')),null)
    assert.deepEqual(posts,[])
    console.log('PASS Google visibility, cancellation, query removal and email fallback')
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
