// Run only with the isolated Rust browser fixture. Requires openpyxl in the local Python test environment.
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
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
async function download(p,name){
 const [file]=await Promise.all([p.waitForEvent('download'),btn(p,name).click()])
 return fs.readFileSync(await file.path())
}
async function bank(b,role){
 const p=await login(b,role,role==='admin'?1366:390)
 const path=base+(role==='admin'?'/question-bank':'/my-questions')
 async function open(){
   await p.goto(path)
   await btn(p,'Import Excel').first().click()
   await btn(p,'Template Kosong').waitFor()
 }
 await open()
 const raw=await download(p,'Template dengan Contoh Soal')
 const convert=(mode,input=raw)=>execFileSync('python',['../backend-rust/tests/bank.py',mode,role],{input})
 convert('empty',await download(p,'Template Kosong'))
 await p.screenshot({path:'../Audit-Matriq/bank-'+role+'.png'})
 const send=async(buffer,drop=false)=>{
   if(drop){
     const dt=await p.evaluateHandle(bytes=>{
       const data=new DataTransfer()
       data.items.add(new File([new Uint8Array(bytes)],'bank.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
       return data
     },Array.from(buffer))
     await p.locator('[role=dialog] .border-dashed').first().dispatchEvent('drop',{dataTransfer:dt})
     await dt.dispose()
   }else await p.locator('[role=dialog] input[type=file]').first().setInputFiles({name:'bank.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer})
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/questions/import/validate')),btn(p,'Parse & Validasi').click()])
   return (await res.json()).data
 }
 assert.equal((await send(raw)).skipped,20)
 await p.getByText('20 baris contoh dilewati.').waitFor()
 await open()
 assert.equal((await send(convert('invalid'))).invalid,6)
 await p.getByText(/Kolom correct_answer/).first().waitFor()
 await open()
 const preview=await send(convert('browser'),true)
 assert.equal(preview.valid,20)
 await p.locator('[role=dialog] summary').first().click()
 await p.getByText('Kunci · D',{exact:true}).first().waitFor()
 await btn(p,'Import 20 Soal').click()
 const [res]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/questions/import')),btn(p,'Import Soal').last().click()])
 assert.equal((await res.json()).data.processed,20)
 await open()
 const exported=await download(p,'Ekspor soal')
 assert.equal(exported.toString('ascii',0,2),'PK')
 console.log(role,'templates, examples skipped, invalid input, drop, preview, import and export passed')
 return preview.rows.map(r=>r.data)
}
async function practice(b,questions){
 const p=await login(b,'siswa',1366)
 const root='http://127.0.0.1:8001/api'
 const loginRes=await fetch(root+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'siswa@example.test',password:process.env.MATRIQ_TEST_PASSWORD.trim()})})
 const {data}=await loginRes.json()
 async function post(url,body,method='POST'){
  const res=await fetch(root+'/user/practice/session'+url,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.token},body:JSON.stringify(body)})
  assert(res.ok,url+' '+res.status)
  return (await res.json()).data
 }
 for(const subtest of new Set(questions.map(q=>q.subtest))){
  const selected=questions.filter(q=>q.subtest===subtest)
  const session=await post('',{subtest,difficulty_levels:[3],category_ids:[...new Set(selected.map(q=>q.category_id))],question_count:selected.length,duration_minutes:15})
  const id='/'+session.session_id
  await p.goto(base+'/practice/session'+id)
  await p.locator('.ut-answer').waitFor()
  for(const [i,actual] of session.questions.entries()){
   const q=selected.find(q=>q.question===actual.question)
   assert(q)
   await p.locator('.numbers nav button').nth(i).click()
   if(i===0&&subtest==='PK'){
    const target=idx=>p.locator('.numbers nav button').nth(idx).click()
    await target(session.questions.findIndex(v=>v.question.startsWith('Jika')))
    await p.locator('.reading math').first().waitFor()
    await target(session.questions.findIndex(v=>v.question.startsWith('Hitung')))
    await p.locator('math mfrac').first().waitFor({timeout:2000})
    if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/bank-formula.png'})
    await target(i)
   }
   const a=p.locator('.ut-answer')
   if(q.question_type==='short')await a.locator('input[type=text]').waitFor()
   else assert.equal(await a.locator('input').count(),q.options.length*(q.options[0].labels?.length||1))
   if(q.question.includes('\\frac'))await p.locator('math').first().waitFor()
   if(q.question.startsWith('|'))await p.locator('[role=table]').first().waitFor()
   await post(id+'/answer',{question_id:actual.question_id,selected_answer:q.correct_answer})
  }
  await post(id+'/complete',{},'PUT')
  await p.reload()
  await p.getByText('Nilai 100%',{exact:true}).waitFor()
  assert.equal(await p.getByText('Pembahasan:',{exact:true}).count(),selected.length)
  if(process.env.TOOLS_SHOTS&&subtest==='PM')await p.screenshot({path:'../Audit-Matriq/bank-review.png',fullPage:true})
 }
 console.log('PASS practice controls and review for 20 imported questions, server grading 100%')
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const rows=await bank(b,'admin')
 await bank(b,'tutor')
 await practice(b,rows)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
