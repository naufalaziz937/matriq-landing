// Requires the isolated browser API. No remote accounts, uploads or friend requests.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert=require('node:assert/strict')
const {login,visit,button,errors}=require('./community.cjs')

async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await login(browser,'siswa',1366)
    p.setDefaultTimeout(30000)
    const cursor=loc=>loc.evaluate(el=>getComputedStyle(el).cursor)
    const search=p.getByLabel('Cari soal atau topik')
    await visit(p,'/friends?tab=search')
    assert.equal(await search.isVisible(),false)
    const local=p.getByLabel('Cari teman',{exact:true})
    assert.match(await cursor(local),/text.svg/)
    assert.match(await cursor(button(p,'Cari')),/pointer.svg/)
    assert.match(await cursor(p.locator('body')),/normal.svg/)
    // Exercise the shared cursor rules without starting a real quiz.
    const originalTheme=await p.locator('html').getAttribute('data-theme')
    for(const mode of ['light','dark']){
     const styles=await p.evaluate(mode=>{
     document.documentElement.dataset.theme=mode
     const root=document.createElement('div')
     root.innerHTML='<div class="scratch"><canvas></canvas></div><span draggable="true">Test</span><textarea></textarea><button disabled>Test</button><input type="text"><a href="/">Test</a>'
     document.body.append(root)
     const styles=[...root.querySelectorAll('canvas,span,textarea,button,input,a')].map(x=>getComputedStyle(x).cursor)
     root.remove()
     return styles
     },mode)
     assert.match(styles[0],/pen.svg.*4 28/)
     assert.match(styles[1],/grab.svg.*16 16/)
     assert.match(styles[2],/text.svg/)
     assert.match(styles[3],/not-allowed.svg/)
     assert.match(styles[4],/text.svg/)
     assert.match(styles[5],/pointer.svg.*13 2/)
     console.log('PASS',mode,'drawing, drag, textarea, disabled, text, link')
     }
    await p.evaluate(theme=>document.documentElement.dataset.theme=theme,originalTheme)
    let requests=0
    await p.route('**/api/showcase',route=>{
      if(route.request().postDataJSON().op!=='search')return route.continue()
      return route.fulfill({json:{success:true,data:{open:true,rows:[{handle:'nala.uji_2',name:'Nala Uji',photo:'/cursors/hand.svg',code:'test',status:requests?'pending':null,outgoing:!!requests}]}}})
    })
    await p.route('**/api/user/social',route=>{
      if(route.request().postDataJSON().op!=='request')return route.continue()
      requests++
      return route.fulfill({json:{success:true,data:{ok:true}}})
    })
    await local.fill('Nala Uji')
    await p.locator('.identity img').waitFor()
    await p.locator('.person .friend-button').click()
    await p.getByText('Permintaan dikirim ke @nala.uji_2.').waitFor()
    await p.locator('.person .state').waitFor()
    assert.equal(await p.locator('.person .friend-button').count(),0)
    assert.equal(requests,1)
    await p.keyboard.press('Control+k')
    await search.fill('@nala.uji_2')
    await p.locator('.mq-quick-search a[href*="nala.uji_2"]').waitFor()
    await p.keyboard.press('Escape')
    await p.unroute('**/api/showcase')
    await visit(p,'/dashboard','main')
    await p.keyboard.press('Control+k')
    await search.fill('akar kuadrat')
    await p.locator('.mq-quick-search a[href*="tab=formula"]').first().waitFor()
    await search.fill('membaca tren')
    const result=p.locator('.mq-quick-search a[href*="pack="]').first()
    await result.waitFor()
    await result.click()
    await p.waitForURL('**/quiz?pack=*')
    await p.locator('.shelf article').first().waitFor()
    await p.keyboard.press('Control+k')
    await p.getByRole('button',{name:'membaca tren',exact:true}).waitFor()
    await p.keyboard.press('Escape')
    console.log('PASS grouped results, recent searches, request feedback and pending state')
    let profile
    await p.route('**/api/profile',async route=>{
      const res=await route.fetch()
      profile=await res.json()
      await route.fulfill({response:res})
    })
    await visit(p,'/account','main h1')
    const toggle=p.getByLabel(/Gunakan kursor Sunburst/)
    await toggle.uncheck()
    await p.reload()
    await toggle.waitFor()
    assert(!/normal.svg/.test(await cursor(p.locator('body'))))
    await toggle.check()
    assert.match(await cursor(p.locator('body')),/normal.svg/)
    await p.route('**/api/profile/photo',async route=>{
      const json=structuredClone(profile)
      json.data.user.foto_profile='/cursors/pen.svg'
      await route.fulfill({json})
    })
    await p.locator('input[type=file]').first().setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('fixture')})
    const avatar=p.locator('.mq-avatar img[src="/cursors/pen.svg"]').first()
    await avatar.waitFor()
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('user')).foto_profile),'/cursors/pen.svg')
    for(const path of ['auth/me','user/dashboard']){
      await p.route('**/api/'+path,async route=>{
        const res=await route.fetch()
        const json=await res.json()
        const user=json.data.user || json.data
        user.foto_profile='/cursors/pen.svg'
        await route.fulfill({json})
      })
    }
    await p.locator('nav a[href="/dashboard"]').first().click()
    await p.waitForURL('**/dashboard')
    await p.locator('header .mq-avatar img[src="/cursors/pen.svg"]').waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS cursor opt-out persistence and account/navbar photo refresh')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,600));process.exitCode=1})
