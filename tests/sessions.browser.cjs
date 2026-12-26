const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = 'http://localhost:3000'
const api = 'http://localhost:8001/api/auth/'
;(async()=>{
  const browser = await chromium.launch({channel:'msedge',headless:true})
  try {
    const ctx = await browser.newContext()
    const refresh = []
    ctx.on('response',r=>{
      if(r.request().method()==='POST' && r.url()===api+'refresh')refresh.push(r.status())
    })
    await ctx.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
    const p = await ctx.newPage()
    await p.goto(base+'/login',{waitUntil:'networkidle'})
    await p.locator('[type=email]').fill('siswa@example.test')
    await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD)
    await p.locator('button[type=submit]').click()
    await p.waitForURL('**/dashboard')
    await p.waitForLoadState('networkidle')
    const readCookie=async()=>(await ctx.cookies(api+'refresh')).find(c=>c.name==='matriq_refresh')
    const before=await readCookie()
    assert(before?.httpOnly&&before.sameSite==='Strict')
    const other=await ctx.newPage()
    await other.goto(base+'/profile',{waitUntil:'networkidle'})
    let release, started
    const hold = new Promise(resolve => { release = resolve })
    const waiting = new Promise(resolve => { started = resolve })
    await p.route('**/api/user/dashboard', async route => {
      started()
      await hold
      await route.continue()
    })
    await p.reload({waitUntil:'domcontentloaded'})
    await waiting
    // Advance only the access-token check in these documents, not server time.
    await Promise.all([p,other].map(tab=>tab.evaluate(async url=>{
      const real=Date.now
      Date.now=()=>real()+880000
      try{
        const result=await window.fetch(url,{headers:{Authorization:'Bearer '+localStorage.token}})
        if(!result.ok)throw Error('Rotated session rejected')
      }finally{Date.now=real}
    },api+'me')))
    assert.deepEqual(refresh,[200])
    assert((await readCookie())?.value!==before.value)
    release()
    await p.locator('[data-purpose="primary-content-column"].learning-enter').waitFor()
    console.log('PASS single rotation across tabs with dashboard in flight')
    const [out]=await Promise.all([p.waitForResponse(r=>r.url()===api+'logout'&&r.request().method()==='POST'),(async()=>{
      await p.getByLabel('Buka menu profil').click()
      await p.getByText('Logout',{exact:true}).click()
    })()])
    assert.equal(out.status(),200)
    await Promise.all([p,other].map(tab=>tab.waitForURL('**/login')))
    assert(!await readCookie())
    assert.deepEqual(refresh,[200])
    console.log('PASS cross-tab logout')
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
