const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const password=process.env.MATRIQ_TEST_PASSWORD
assert(password)
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 for(const name of ['siswa','admin','tutor']){
 const page=await browser.newPage()
 page.setDefaultTimeout(30000);const requests=[]
 page.on('pageerror',err=>requests.push(['pageerror '+err.message,500]))
 page.on('response',r=>{if(r.url().startsWith('http://localhost:8001/api/'))requests.push([new URL(r.url()).pathname,r.status()])})
 await page.route('**/*',r=>['http://localhost:3000','http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 try{
 await page.goto('http://localhost:3000/login',{waitUntil:'networkidle'})
 await page.locator('input[type=email]').fill(name+'@example.test')
 await page.locator('input[type=password]').fill(password)
 await page.locator('button[type=submit]').click()
 await page.waitForURL('**/dashboard',{timeout:30000})
 await page.waitForLoadState('networkidle')
 await page.reload({waitUntil:'networkidle'})
 assert(requests.some(([path,s])=>path==='/api/auth/me'&&s===200))
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.user).email),name+'@example.test')
 if(name==='siswa'){
 await page.goto('http://localhost:3000/practice/start?subtest=PK',{waitUntil:'networkidle'})
 await page.getByLabel(/Fundamental/).check()
 await page.locator('label').filter({hasText:/1$/}).filter({has:page.locator('input[type=checkbox]')}).first().locator('input').check()
 await page.getByText(/^[1-9]\d* soal tersedia sesuai pilihan/).waitFor()
 const count=page.getByLabel(/Jumlah soal/)
 if(await count.inputValue()!=='1')await count.fill('1')
 await count.blur()
 await page.getByText('Tinjau Ringkasan').click()
 await page.getByRole('button',{name:'Mulai Latihan'}).click()
 await page.waitForURL('**/practice/session/*')
 await page.getByRole('button',{name:/^A\s*4$/}).click()
 await page.getByText('Simpan Jawaban').waitFor({state:'hidden'})
 await page.waitForLoadState('networkidle')
 await page.getByRole('button',{name:'Kumpulkan',exact:true}).click()
 await page.getByRole('button',{name:'Kumpulkan',exact:true}).last().click()
 await page.getByText('Lihat hasil',{exact:true}).click()
 await page.getByText('Latihan Selesai',{exact:true}).waitFor()
 await page.getByRole('heading',{name:/Dua ditambah dua/}).waitFor()
 await page.getByText(/Pembahasan:/).first().waitFor()
 assert(!/NaN/.test(await page.locator('main').innerText()))
 await page.goto('http://localhost:3000/dashboard',{waitUntil:'networkidle'})
 }
 const pages={
  siswa:['profile','study-plan','roadmap','tryout-recap','analytics','achievements','practice'],
  tutor:['profile','my-questions','my-moderation','student-insights','tutor-analytics'],
  admin:['users','campuses','reports','settings','moderation','question-bank','student-progress','tryout-recap','analytics']
 }
 for(const route of pages[name]){
   const response=await page.goto('http://localhost:3000/'+route,{waitUntil:'networkidle'})
   assert(response.ok(),route)
   assert.equal(new URL(page.url()).pathname,'/'+route,route)
   assert((await page.locator('body').innerText()).length>50,route)
   console.log('PASS',name,route)
 }
 await page.getByLabel('Buka menu profil').click()
 await page.getByText('Logout',{exact:true}).click()
 await page.waitForURL('**/login')
 assert.equal(await page.evaluate(()=>localStorage.getItem('token')),null)
 assert(requests.every(([,s])=>s<400))
 }catch(e){console.log('Failed on',new URL(page.url()).pathname,await page.locator('input[type=number]').evaluateAll(inputs=>inputs.map(i=>i.value)));throw e}finally{console.log(name,requests);await page.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
