// Run against the isolated Rust API. No production accounts or uploads.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert=require('node:assert/strict')
const {login,visit,base,button,errors}=require('./community.cjs')

async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  const p=await login(browser,'siswa',1366)
  try {
    const profile=button(p,'Buka menu profil')
    const classroom=p.getByRole('link',{name:'Classroom',exact:true})
    await classroom.waitFor()
    await p.locator('[data-feature]').last().waitFor()
    for (const width of [1366,768,375,320]){
      await p.setViewportSize({width,height:780})
      for(const mode of ['Terang','Gelap']){
        await profile.click()
        const menu=p.locator('.mq-profile')
        await menu.getByRole('button',{name:mode}).click()
        assert.deepEqual(await menu.locator('a').allInnerTexts(),['Profil Saya','Cari Teman','Riwayat Pertandingan','Pengaturan'])
        assert(!/Upgrade|MatrIQ Pro/.test(await menu.innerText()))
        await p.waitForTimeout(350)
        const box=await menu.boundingBox()
        assert(box.x>=0 && box.x+box.width<=width+1)
        assert.equal(await menu.locator('[aria-pressed=true]').count(),1)
        await p.screenshot({path:'.artifacts/community-test/prefs-'+width+'-'+mode+'.png'})
        await p.keyboard.press('Escape')
        await menu.waitFor({state:'hidden'})
        const colors=await p.locator('[data-feature]').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor))
        assert.equal(new Set(colors).size,4,JSON.stringify(colors))
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
        await p.locator('[data-purpose=features-grid]').screenshot({path:'.artifacts/community-test/tiles-'+width+'-'+mode+'.png'})
        console.log('PASS cards and navigation',width,mode)
      }
    }
    await profile.click()
    await p.locator('.mq-profile').getByText('Cari Teman').click()
    await p.locator('.mq input[type=search]').fill('@uji.nama')
    await p.waitForTimeout(650)
    assert.equal(await p.locator('.mq [role=alert]').count(),0)
    await visit(p,'/history','#matches')
    assert.equal(new URL(p.url()).pathname,'/profile')
    await visit(p,'/account','main h1')
    assert.equal(await p.getByText(/Pasang aplikasi|Pasang MatrIQ/).count(),0)
    assert(await p.evaluate(()=>!window.dispatchEvent(new Event('beforeinstallprompt',{cancelable:true}))))
    await visit(p,'/showcase','.file-zone')
    const handle=p.locator('input[aria-describedby=handle-rule]')
    for(const name of ['@nazmi.nur','Nazmi_123','nama salah','@@nama','nama-1']){
      await handle.fill(name)
      assert.equal(await handle.evaluate(e=>e.validity.valid),['@nazmi.nur','Nazmi_123'].includes(name))
    }
    const file=p.locator('.file-zone input')
    await file.setInputFiles('package.json')
    await p.getByText(/Format tidak sesuai/).waitFor()
    let finish
    const gate=new Promise(resolve=>{finish=resolve})
    await p.route('**/api/community-image',async r=>{await gate;await r.abort()})
    await file.setInputFiles('public/icon-192.png')
    await p.locator('.file-field progress').waitFor()
    await p.locator('.file-detail img').waitFor()
    finish()
    await p.getByText(/Gambar belum terunggah/).waitFor()
    await button(p,'Hapus pilihan').click()
    assert.equal(await p.locator('.file-detail').count(),0)
    assert.deepEqual(errors,[])
    console.log('PASS friend search, private history, install suppression, validation and upload recovery')
  } catch(e) {
    await p.screenshot({path:'.artifacts/community-test/refine-error.png'})
    console.error(errors)
    throw e
  } finally { await p.context().close(); await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
