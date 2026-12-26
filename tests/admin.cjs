const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const {login,visit,button,errors}=require('./community.cjs')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await login(browser,'admin',1366)
 p.setDefaultTimeout(16000)
 const choose=async(name,text)=>{
 await p.getByRole('combobox',{name,exact:true}).first().click()
 await p.getByRole('option',{name:text,exact:true}).click()
 }
 await visit(p,'/tools','main h1')
 assert.equal(await p.locator('aside img[alt="MatrIQ Mascot"]').count(),0)
 assert.equal(await p.locator('header').getByText('Import AI Soal').count(),0)
 await button(p,'Buka menu profil').click()
 await button(p,'Gelap').click()
 await p.keyboard.press('Escape')
 for(const width of [1366,768,375]){
 await p.setViewportSize({width,height:740})
 await p.waitForTimeout(350)
 const reset=await button(p,'Reset filter').boundingBox()
 assert.equal(reset.height,44)
 assert(reset.width<180)
 }
 await button(p,'Kirim notifikasi').click()
 await p.getByLabel('Judul',{exact:true}).fill('Cek penerima')
 await p.getByLabel('Pesan',{exact:true}).fill('Pesan uji lokal')
 assert(await button(p,'Simpan').isDisabled())
 await choose('Penerima','Pengguna')
 const search=p.locator('dialog input[type=search]:not(.app-select-search)')
 for(const name of ['teman','siswa']){
 await search.fill(name)
 await p.locator('dialog .results button').filter({hasText:name}).first().click()
 }
 await p.getByText('2 penerima',{exact:true}).waitFor()
 assert(await p.locator('dialog .results button').first().isDisabled())
 await p.screenshot({path:'.artifacts/community-test/composer.png'})
 await button(p,'Hapus siswa').click()
 await p.getByText('1 penerima',{exact:true}).waitFor()
 await choose('Pengiriman','Sekarang')
 p.once('dialog',d=>d.accept())
 await button(p,'Kirim').click()
 await p.getByText('Pesan masuk antrean pengiriman.').waitFor()
 const recipient=await login(browser,'teman',375)
 await visit(recipient,'/inbox')
 await recipient.getByText('Pesan uji lokal').first().waitFor()
 const other=await login(browser,'siswa',768)
 await visit(other,'/inbox')
 assert.equal(await other.getByText('Pesan uji lokal').count(),0)
 console.log('PASS admin targeted message and inbox isolation')
 await visit(p,'/duplicates')
 await choose('Keputusan','Shared Stimulus')
 await p.getByText(/Bacaan serupa/).first().waitFor()
 assert.equal(await p.getByText('Arsipkan soal').count(),0)
 await visit(p,'/campuses','main h1')
 await p.locator('.mq-pages').first().waitFor()
 assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement,'::-webkit-scrollbar-thumb').backgroundColor),'rgb(136, 174, 255)')
 for(const width of [1366,768,375]){
 await p.setViewportSize({width,height:580})
 await p.waitForTimeout(450)
 for(const fraction of [.15,.3,.45,.65,.8,.9,1,0,1]){
 await p.evaluate(f=>window.scrollTo({top:document.body.scrollHeight*f,behavior:'instant'}),fraction)
 await p.waitForTimeout(fraction===1?340:90)
 assert(await p.evaluate(()=>{
 const btn=document.querySelector('.mq-to-top')
 if(!btn||getComputedStyle(btn).visibility==='hidden')return true
 const r=btn.getBoundingClientRect()
 return [...document.querySelectorAll('.mq-pages,nav.fixed,.mq-toolbar')].every(el=>{
 const a=el.getBoundingClientRect()
 return !a.width||a.right<=r.left||r.right<=a.left||a.bottom<=r.top||a.top>=r.bottom
 })
 }))
 }
 }
 await visit(p,'/question-bank','main h1')
 await button(p,'Import AI Soal').click()
 await p.waitForURL('**/dashboard?action=import')
 await p.locator('[role=dialog]:visible,dialog[open]').first().waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS shared stimulus, scroll collisions and AI import')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,730));process.exitCode=1})
