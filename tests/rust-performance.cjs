const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const base = 'http://localhost:3000'
const password = process.env.MATRIQ_TEST_PASSWORD
async function measure() {
  assert(password)
  const browser = await chromium.launch({channel:'msedge',headless:true})
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(90000)
    await page.goto(base + '/login', {waitUntil:'domcontentloaded'})
    await page.locator('input[type=email]').fill('siswa@example.test')
    await page.locator('input[type=password]').fill(password)
    const first = performance.now()
    await page.locator('button[type=submit]').click()
    const content = page.locator('[data-purpose="primary-content-column"].learning-enter')
    await content.waitFor()
    console.log('login-to-content', Math.round(performance.now()-first))
    for (let i=0; i<6; i++) {
      const start = performance.now()
      const res = await page.goto(base+'/dashboard', {waitUntil:'domcontentloaded'})
      assert(res.ok())
      await content.waitFor()
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      console.log('dashboard',i,Math.round(performance.now()-start))
    }
  } finally { await browser.close() }
}
measure().catch(e=>{console.error(e.message);process.exitCode=1})
