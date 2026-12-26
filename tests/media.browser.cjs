// Disposable PostgreSQL fixture only. Delete exclusively the banner returned by this test.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base='http://localhost:3000'
const api='http://localhost:8001/api/admin/'
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const page=await browser.newPage()
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    await page.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
    await page.goto(base+'/login',{waitUntil:'networkidle'})
    await page.locator('[type=email]').fill('admin@example.test')
    await page.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD)
    await page.locator('button[type=submit]').click()
    await page.waitForURL('**/dashboard')
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.user).user_id),100002)
    await page.goto(base+'/settings',{waitUntil:'networkidle'})
    await click('Umum & Branding')
    const field=page.getByText('Banner halaman login',{exact:true}).locator('..')
    await field.locator('input').setInputFiles('../backend-rust/tests/pixel.png')
    await page.locator('img[alt=Banner][src^=blob]').waitFor()
    const save=async()=>{
      const [r]=await Promise.all([page.waitForResponse(r=>r.url()===api+'settings'&&r.request().method()==='PUT'),click('Simpan perubahan')])
      assert.equal(r.status(),200)
      return (await r.json()).data.general.app_banner
    }
    const url=await save()
    assert(url.includes('/matriq/testing/branding/'))
    const id=url.split('/').pop().split('.')[0]
    await click('Buka pustaka media')
    await page.getByLabel('Cari media').fill(id)
    await click('Cari')
    const card=page.locator('article').filter({hasText:id})
    await card.waitFor()
    for(const width of [320,768,1280,1920]){
      await page.setViewportSize({width,height:900})
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    const remove=async expected=>{
      await card.getByText('Hapus gambar').click()
      const [r]=await Promise.all([page.waitForResponse(r=>r.url().startsWith(api+'media/')&&r.request().method()==='DELETE'),click('Ya, hapus')])
      assert.equal(r.status(),expected)
    }
    await remove(409)
    await field.getByText('Gunakan default').click()
    assert.equal(await save(),'')
    await remove(200)
    await card.waitFor({state:'detached'})
    console.log('PASS banner preview, responsive search, protection and deletion')
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
