// Requires the isolated PostgreSQL API with CORS allowing this local origin.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const password = require('node:fs').readFileSync('../backend-rust/.local/test-password', 'utf8').trim()
const base = 'http://localhost:34128'
const errors = []
const button = (p, name) => p.getByRole('button', { name, exact: true }).last()
async function choose(page,label,value){
  await page.getByRole('combobox',{name:label,exact:true}).first().click()
  await page.getByRole('option',{name:value,exact:true}).click()
}
async function login(b, name, width) {
  const p = await b.newPage({ viewport: { width, height: 900 } })
  p.setDefaultTimeout(12000)
  await p.route('**/*', (route) =>
    [base, 'http://localhost:8001'].includes(new URL(route.request().url()).origin)
      ? route.continue()
      : route.abort(),
  )
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
  p.on('console', (msg) => {
    if (msg.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(msg.text()))
      errors.push(msg.text().slice(0, 160))
  })
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('8001')) console.log('HTTP', r.status(), r.url())
  })
  await p.goto(base + '/login')
  await p.locator('[type=email]').fill(name + '@example.test')
  await p.locator('[type=password]').fill(password)
  await p.locator('button[type=submit]').click()
  await p.waitForURL('**/dashboard')
  return p
}
async function visit(p, path, selector = '.mq h1') {
  await p.goto(base + path)
  await p.locator(selector).first().waitFor()
  await p.waitForTimeout(500)
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path + ' overflow')
  const error = await p.locator('.mq [role=alert]:visible').allTextContents()
  assert.deepEqual(error, [], path + ' ' + error)
  if (process.env.COMMUNITY_SHOTS)
    await p.screenshot({
      path:
        '.artifacts/community-test/' + path.split('?')[0].slice(1) + '-' + p.viewportSize().width + '.png',
    })
  console.log('PASS', path, p.viewportSize().width)
}
async function run() {
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const tutor = await login(b, 'tutor', 1366)
    await visit(tutor, '/classroom')
    await button(tutor, 'Buat kelas').click()
    const name = 'Kelas ' + Date.now()
    await tutor.getByLabel('Nama kelas').fill(name)
    await button(tutor, 'Simpan kelas').click()
    await tutor.getByRole('heading', { name }).waitFor()
    await button(tutor, 'Kelola kelas').click()
    const code = await tutor.locator('.mq code').innerText()
    await button(tutor, 'Tugas').click()
    await button(tutor, 'Buat tugas').click()
    await tutor.getByLabel('Judul tugas').fill('Latihan PK')
    await choose(tutor,'Sumber','Subtes')
    await choose(tutor,'Publikasi','Sekarang')
    await tutor.locator('input[type=datetime-local]').fill('2035-10-10T10:00')
    await button(tutor, 'Simpan tugas').click()
    await tutor.getByRole('heading', { name: 'Latihan PK' }).waitFor()
    const s = await login(b, 'siswa', 375)
    await visit(s, '/classroom?join=' + code)
    await button(s, 'Gabung kelas').click()
    await button(s, 'Mulai tugas').click()
    await s.locator('.ut-answer input').first().check()
    await button(s, 'Kumpulkan tugas').click()
    await button(s, 'Kembali ke tugas').waitFor()
    await button(tutor, 'Perkembangan').click()
    await button(tutor, 'Unduh CSV sesuai filter').waitFor()
    if (process.env.COMMUNITY_SHOTS) await tutor.screenshot({path:'.artifacts/community-test/report.png'})
    const download = tutor.waitForEvent('download')
    await button(tutor, 'Unduh CSV sesuai filter').click()
    assert((await download).suggestedFilename().endsWith('.csv'))
    console.log('PASS create, publish, join, submit and CSV')
    await visit(s, '/profile', '.mq article')
    assert.equal(await s.locator('[data-purpose=navigation-sidebar]').count(), 0)
    await visit(s, '/showcase')
    await s.getByLabel('Bio', { exact: true }).fill('Catatan belajar')
    await button(s, 'Simpan profil').click()
    await s.waitForURL('**/profile')
    await s.getByText('Catatan belajar',{exact:true}).waitFor()
    await s.getByText('Profil disimpan.').first().waitFor()
    await visit(s, '/account', 'h1')
    await visit(s, '/friends')
    await button(s, 'Cari').click()
    await s.locator('.mq input[type=search]').fill('uji')
    await visit(s, '/history', '#matches')
    assert.equal(new URL(s.url()).pathname, '/profile')
    await visit(s, '/inbox')
    await s.setViewportSize({width:320,height:800})
    await visit(s, '/profile', '.mq article')
    await visit(s, '/showcase')
    await visit(s, '/friends')
    await visit(s, '/classroom')
    const admin = await login(b, 'admin', 390)
    await visit(admin, '/duplicates')
    await visit(admin, '/broadcasts')
    await button(admin, 'Tulis pesan').click()
    await admin.getByLabel('Judul', { exact: true }).fill('Catatan')
    await admin.getByLabel('Pesan', { exact: true }).fill('Pesan untuk siswa')
    await button(admin, 'Simpan').click()
    await admin.getByText('Draft disimpan.').waitFor()
    await admin.locator('.mq article').filter({hasText:'Draft'}).first().getByRole('button',{name:'Edit'}).click()
    await choose(admin,'Penerima','Kelas')
    await choose(admin,'Pilih penerima',name+' (#'+new URL(tutor.url()).searchParams.get('id')+')')
    await choose(admin,'Pengiriman','Sekarang')
    admin.once('dialog',dialog=>dialog.accept())
    await button(admin,'Kirim').click()
    await admin.getByText(/1 terkirim/).first().waitFor()
    await visit(s,'/inbox')
    await s.getByText('Pesan untuk siswa').first().waitFor()
    await button(s,'Tandai semua dibaca').click()
    await visit(s,'/inbox')
    assert.equal(await s.locator('.mq article strong').filter({hasText:'Baru'}).count(),0)
    console.log('PASS class broadcast and mark all read')
    assert.deepEqual(errors, [])
    console.log('PASS profile save and admin draft, no uncaught browser errors')
  } catch (e) {
    for (const p of b.contexts().flatMap((c) => c.pages()))
      console.log(p.url(), (await p.locator('body').innerText()).slice(-440))
    console.log(errors)
    throw e
  } finally {
    await b.close()
  }
}
module.exports = { login, visit, base, button, errors }
if (require.main === module) run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
