const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base=process.env.BASE_URL || 'http://localhost:3000'

async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
   const p=await browser.newPage({viewport:{width:375,height:812}})
   p.setDefaultTimeout(16000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('dialog',async d=>{errors.push(d.type());await d.dismiss()})
   await p.goto(base+'/login')
   const email=p.locator('[type=email]')
   await email.fill('invalid-address')
   await email.evaluate(el=>el.reportValidity())
   await p.locator('[role=alert]').filter({hasText:'email'}).first().waitFor()
   await email.fill('user@example.test')
   assert.equal(await email.getAttribute('aria-invalid'),null)
   await email.fill('siswa@example.test')
   await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD.trim())
   await p.locator('button[type=submit]').click()
   await p.waitForURL('**/dashboard*')
   await p.locator('[data-purpose=navigation-sidebar] [aria-current=page]').waitFor({state:'attached'})
   await p.waitForLoadState('networkidle')
   await p.goto(base+'/faq',{waitUntil:'networkidle'})
   await p.locator('.faq-page .app-select-trigger').waitFor()
   const choices=p.getByRole('combobox',{name:'Kategori FAQ'})
   await choices.focus()
   await p.keyboard.press('Enter')
   await p.getByRole('option',{name:'Semua kategori'}).waitFor()
   if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/faq-options.png',animations:'disabled'})
   await p.keyboard.press('Escape')
   assert.equal(await choices.getAttribute('aria-expanded'),'false')
   assert.deepEqual(errors,[])
   console.log('PASS student FAQ keyboard and public login inline validation')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
