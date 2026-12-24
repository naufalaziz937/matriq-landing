const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const base = 'http://localhost:3000'
const style = element => {
  const css = getComputedStyle(element)
  return [css.backgroundColor, css.color, css.borderColor, css.boxShadow, css.transition, getComputedStyle(element.querySelector('svg')).color]
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const role of ['siswa','admin','tutor']) {
      const p = await browser.newPage({ viewport: {width:1366,height:840} })
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      p.setDefaultTimeout(12000)
      await p.goto(base + '/login')
      await p.locator('[type=email]').fill(role+'@example.test')
      await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD.trim())
      await p.locator('button[type=submit]').click()
      await p.waitForURL('**/dashboard*')
      const current = p.locator('[data-purpose=navigation-sidebar] button[aria-current=page]')
      const expected = await current.evaluate(style)
      const check = async () => {
        await current.filter({hasText:'Alat Belajar'}).waitFor()
        await current.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
        assert.deepEqual(await current.evaluate(style), expected)
      }
      await p.goto(base+'/tools?tab=formula')
      await check()
      await p.getByRole('link',{name:'Kamus UTBK',exact:true}).click()
      await p.waitForURL('**/tools?tab=word')
      await p.reload()
      await check()
      if (role==='siswa') {
        for (const label of ['Koleksi Saya','Matriq Focus']) {
          await p.getByRole('link',{name:label,exact:true}).click()
          await check()
        }
        await p.goBack()
        await check()
        await p.goForward()
        await check()
        const goal=p.getByRole('combobox',{name:'Target sesi harian'})
        await goal.waitFor()
        assert.equal(await goal.innerText(),await goal.evaluate(el=>el.closest('label').querySelector('select').selectedOptions[0].label))
      }
      if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/sidebar-'+role+'.png',animations:'disabled'})
      await p.setViewportSize({width:390,height:844})
      if(role==='siswa')await p.getByRole('button',{name:'Lainnya',exact:true}).click()
      const active=p.locator('button[aria-current=page]:visible').filter({hasText:'Alat Belajar'})
      await active.waitFor()
      assert.deepEqual((await active.evaluate(style)).slice(0,4),expected.slice(0,4))
      await active.evaluate(el=>Promise.all((el.closest('[role=dialog]')||el).getAnimations().map(a=>a.finished)))
      if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/sidebar-mobile-'+role+'.png',animations:'disabled'})
      assert.deepEqual(errors,[])
      await p.close()
      console.log('PASS navigation',role)
    }
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
