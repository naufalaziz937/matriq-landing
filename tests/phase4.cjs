// Run from frontend/ against a fresh isolated API on :8001 and the production Nuxt build on :3000.
// MATRIQ_BROWSER_FIXTURES, MATRIQ_SOCIAL, MATRIQ_LEARNING and MATRIQ_QUIZ_BANK must be on for Rust.
// Set PLAYWRIGHT_MODULE and MATRIQ_TEST_PASSWORD for this process. Excel checks use Python openpyxl.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || "playwright")
const assert=require('node:assert/strict')
const base='http://localhost:3000'

assert(process.env.MATRIQ_TEST_PASSWORD)
const errors=[]
async function signIn(b,role,width){
const p=await b.newPage()
await p.setViewportSize({width,height:800})
p.setDefaultTimeout(16000)
await p.route('**/*',r=>['http://localhost:8001',base].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
p.on('pageerror',e=>errors.push(e.message.slice(0,140)))
await p.goto(base+'/login',{waitUntil:'networkidle'})
await p.locator('[type=email]').fill(role+'@example.test')
await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD)
await p.locator('button[type=submit]').click()
await p.waitForURL('**/dashboard')
return p}

async function catalog(login){
const a=await login('admin',1366)
await a.goto(base+'/campuses',{waitUntil:'networkidle'})
await a.locator('.planning-admin summary').click()
await a.locator('.planning-admin input[type=file]').setInputFiles('../backend-rust/data/unesa-2026.xlsx')
await a.getByText('Pratinjau 119 baris').waitFor()
await a.getByText('Konfirmasi dan simpan').click()
await a.getByText('Data tersimpan.').first().waitFor()
const p=await login('siswa',390)
await p.goto(base+'/tryout-recap/planning',{waitUntil:'networkidle'})
await p.locator('form.filters input').first().fill('Universitas Negeri Surabaya')
await p.getByText('Cari prodi',{exact:true}).click()
await p.getByText(/SNBT 2027 belum terverifikasi/).first().waitFor()
await p.getByText('+ Bandingkan').first().click()
await p.getByText(/Ada prodi yang belum/).waitFor()
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
console.log("PASS import and simulation")
}

async function comparison(login){
const p=await login('siswa',390)
for(let i=0;i<2;i++){
await p.goto(base+'/tryout-recap/create',{waitUntil:'networkidle'})
await p.locator('form input[type=date]').fill('2027-02-0'+(i+1))
await p.getByLabel('LIP',{exact:true}).fill(String(610+i*15))
await p.getByRole('button',{name:'Simpan Rekap'}).click()
await p.waitForURL('**/tryout-recap')
}
await p.getByRole('link',{name:/Bandingkan/}).first().click()
await p.waitForURL('**/tryout-recap/comparison')
await p.locator('.comparison table input').first().check()
for(const ext of ['Excel','CSV']){
const d=p.waitForEvent('download')
await p.getByRole('button',{name:'Ekspor '+ext}).click()
const f=await d
if(ext==='Excel')require('node:child_process').execFileSync('python',['-c',"import openpyxl,sys; f=open(sys.argv[1],'rb'); w=openpyxl.load_workbook(f); assert w.active.max_row==2 and w.active['J2'].value==625",await f.path()])
console.log(f.suggestedFilename())}
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
}

async function settings(login){
for(const [role,path,w] of [['admin','/settings',1366],['tutor','/tutor-analytics',390]]){
 const p=await login(role,w)
 await p.goto(base+path,{waitUntil:'networkidle'})
 if(role==='admin') await p.locator('[aria-label="Mode pengaturan"] button').last().click()
 if(role==='admin')await p.getByRole('button',{name:'Learning',exact:true}).first().click()
 const el=p.locator('.engagement')
 await el.locator('h2').first().waitFor()
 if(role==='admin')await el.getByText('Simpan aturan').click()
 if(path==='/achievements' && await el.locator('select').inputValue()!=='Asia/Makassar')await el.locator('select').selectOption('Asia/Makassar')
 if(role==='admin')await el.getByText('Perubahan tersimpan.').waitFor()
 assert(await el.evaluate(x=>x.scrollWidth<=x.clientWidth+1))
 console.log(role,path,await el.locator('h2').first().textContent())
 await p.close()
}
}

async function friends(login){
async function team(name,w){
 const p=await login(name,w)
 await p.goto(base+'/achievements',{waitUntil:'networkidle'})
 const t=p.locator('section.team')
 await t.getByText('Aktifkan kode teman').click()
 await t.locator('code').first().waitFor()
 assert(await t.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 return t
}
const x=await team('siswa',390), y=await team('teman',1366)
await x.getByLabel('Kode teman').fill(await y.locator('code').first().textContent())
await x.getByText('Kirim permintaan').click()
await x.getByText(/Menunggu jawaban/).first().waitFor()
await y.getByText('Perbarui').click()
await y.getByText('Terima',{exact:true}).click()
await y.getByText('Hapus teman').waitFor()
await x.getByText('Perbarui').click()
await x.getByText('Hapus teman').waitFor()
await x.getByLabel('Nama tantangan').fill('Pekan belajar')
await x.getByText('Buat tantangan').click()
await x.getByText(/^Undang /).click()
await x.getByText('Perbarui').waitFor()
await y.getByText('Perbarui').click()
await y.getByText('Terima undangan').click()
await y.locator('progress').waitFor()
assert(await x.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
console.log('PASS social team desktop/mobile')
}

async function floating(login){
for(const [role,routes] of [['siswa','dashboard tryout-recap/planning tryout-recap/comparison tryout-recap tryout-recap/create practice practice/start practice/configure/PK practice/notebook quiz roadmap study-plan achievements analytics profile faq'],['tutor','dashboard my-questions tutor/questions my-moderation tutor-analytics student-insights profile quiz faq']]){
 const p=await login(role,390)
 for(const route of routes.split(' ')){
 await p.goto(base+'/'+route,{waitUntil:'networkidle'})
 const dial=p.locator('.support-dial:not(.sample) .main')
 await dial.waitFor()
 assert.equal(await dial.count(),1)
 for(const width of [390,1366]){
 await p.setViewportSize({width,height:780})
 await p.waitForTimeout(220)
 const before=await dial.boundingBox()
 await p.evaluate(()=>{window.scrollTo(0,1100);document.querySelectorAll('main,section,div').forEach(el=>{if(el.scrollHeight>el.clientHeight&&/auto|scroll/.test(getComputedStyle(el).overflowY))el.scrollTop=400})})
 await p.waitForTimeout(160)
 const after=await dial.boundingBox()
 assert(Math.abs(before.y-after.y)<2&&after.x>width-105,route+' '+width)
 }
 if(route==='tryout-recap/planning'){await dial.click();await p.keyboard.press('Escape');assert.equal(await dial.getAttribute('aria-expanded'),'false')}
 console.log(role,route,new URL(p.url()).pathname)
 }
}
}

async function offline(login){
const p=await login('siswa',1366)
await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
await p.goto(base+'/profile',{waitUntil:'networkidle'})
await p.getByText("Pasang MatrIQ di perangkat ini").waitFor()
const cdp=await p.context().newCDPSession(p)
const report=await cdp.send('Page.getInstallabilityErrors')
console.log('Installability',report.installabilityErrors)
assert.deepEqual(report.installabilityErrors,[])
const cache=async()=>await p.evaluate(async()=>{const keys=await caches.keys();return (await Promise.all(keys.map(async key=>(await(await caches.open(key)).keys()).map(x=>new URL(x.url).pathname)))).flat().sort()})
const shell=['/icon-192.png','/icon-512.png','/icon-mask.png','/manifest.webmanifest','/offline.html']
assert.deepEqual(await cache(),shell)
await p.getByLabel('Buka menu profil').first().click()
await p.getByText('Logout',{exact:true}).first().click()
if(!p.url().includes('/login'))await p.getByRole('button',{name:/^Keluar$|^Ya, keluar$|^Logout$/i}).last().click({timeout:2300}).catch(()=>{})
await p.waitForURL('**/login')
assert.equal(await p.evaluate(()=>localStorage.getItem('token')),null)
await p.locator('[type=email]').fill('tutor@example.test')
await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD)
await p.locator('button[type=submit]').click()
await p.waitForURL('**/dashboard')
await p.goto(base+'/tutor-analytics',{waitUntil:'networkidle'})
await p.locator('.engagement h2').waitFor()
assert.deepEqual(await cache(),shell)
console.log('Logout, switch and isolated shell OK')
await p.context().setOffline(true)
await p.getByText(/Tetap di halaman ini/).waitFor()
await p.reload({waitUntil:'domcontentloaded'})
await p.getByText('Koneksi terputus',{exact:true}).waitFor()
assert(!/Tutor|siswa@example/.test(await p.locator('body').innerText()))

await p.context().setOffline(false)
await p.locator('.engagement h2').waitFor({timeout:25000}).catch(async e=>{throw e})
console.log('PASS offline + reconnect')
}

async function run(){
 for(const scenario of [catalog, comparison, settings, friends, floating, offline]){
   const browser = scenario === offline
     ? await chromium.launchPersistentContext('',{channel:'chrome',headless:true})
     : await chromium.launch({channel:'chrome'})
   try {
     await scenario((role,width)=>signIn(browser,role,width))
     assert.deepEqual(errors,[])
     console.log('PASS',scenario.name)
   } finally {await browser.close()}
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
