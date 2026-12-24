// Run on the production Nuxt build against the local isolated Rust browser fixture with MATRIQ_ROOMS and MATRIQ_QUIZ_BANK.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base='http://localhost:3000'
const errors=[]
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function login(b,name,width,url=base+'/login'){
 const context=await b.newContext({viewport:{width,height:880},permissions:['clipboard-read','clipboard-write'],hasTouch:true})
 const p=await context.newPage()
 p.setDefaultTimeout(16000)
 // Exercise the clipboard branch without sending invitations through the OS share sheet.
 await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:undefined}))
 await p.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 p.on('response',r=>{if(r.url().endsWith('/rooms')&&r.status()>=400)console.log('room response',r.status())})
 await p.goto(url)
 await p.locator('[type=email]').fill(name+'@example.test')
 await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD.trim())
 await p.locator('button[type=submit]').click()
 if(url.endsWith('login'))await p.waitForURL('**/dashboard*')
 else await btn(p,'Saya siap').waitFor()
 return p
}
async function shot(p,name){
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
 if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/tools-'+name+'.png',fullPage:true})
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const h=await login(b,'siswa',1340)
 const api='http://localhost:8001/api'
 const token=async role=>(await (await h.request.post(api+'/auth/login',{data:{email:role+'@example.test',password:process.env.MATRIQ_TEST_PASSWORD.trim()}})).json()).data.token
 const admin=await token('admin'),user=await token('siswa')
 async function request(path,data,t=user){
 const res=await h.request.fetch(api+path,{headers:{Authorization:'Bearer '+t},method:data?'POST':'GET',data})
 assert(res.ok(),path+' '+res.status())
 return (await res.json()).data
 }
 for(const subtest of ['PM','PU']){
   const rows=await request('/user/practice/subtests/'+subtest+'/categories')
   const cat=rows.find(x=>x.available_questions)||rows[0]
   assert(cat,subtest+' category')
   for(const n of [3,5])await request('/admin/questions',{subtest,category:cat.name,difficulty:'hard',difficulty_level:4,question:'Hitung '+n+' kali dua.',explanation:'Kalikan dengan dua.',question_type:'short',options:[{format:'integer'}],correct_answer:String(n*2),status:'active'},admin)
   const session=await request('/user/practice/session',{subtest,category_ids:[cat.id],difficulty_levels:[4],question_count:2,duration_minutes:15})
   await h.goto(base+'/practice/session/'+session.session_id)
   await h.getByLabel('Jawaban',{exact:true}).fill('6')
   await btn(h,'Kalkulator').click()
   await h.getByLabel('Perhitungan').fill('3*2')
   await btn(h,'=').click()
   await btn(h,'Tutup kalkulator').click()
   await btn(h,'Coretan').click()
   const canvas=h.locator('.scratch canvas')
   const image=()=>canvas.evaluate(c=>c.toDataURL())
   const empty=await image()
   await canvas.tap()
   const ink=await image()
   assert.notEqual(ink,empty)
   await btn(h,'Tutup coretan').click()
   await h.getByRole('button',{name:/Berikutnya/}).click()
   await btn(h,'Coretan').click()
   assert.equal(await image(),empty)
   await btn(h,'Tutup coretan').click()
   await h.getByRole('button',{name:/Sebelumnya/}).click()
   assert.equal(await h.getByLabel('Jawaban',{exact:true}).inputValue(),'6')
   await btn(h,'Coretan').click()
   assert.equal(await image(),ink)
   await btn(h,'Tutup coretan').click()
   await btn(h,'Kalkulator').click()
   assert.equal(await h.getByLabel('Perhitungan').inputValue(),'6')
   await shot(h,'aids-'+subtest)
   await btn(h,'Tutup kalkulator').click()
   console.log('PASS',subtest)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
