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
 const cat=(await request('/user/practice/subtests/PK/categories')).find(x=>x.available_questions)
 const answers={matrix:'AB',multi:'AC',short:'1/2',multiple_choice:'A'}
 for(const [kind,key] of Object.entries(answers)){
 const options=kind==='short'?[{format:'fraction'}]:Array.from(kind==='matrix'?'AB':'ABCDE',key=>({key,text:'Opsi '+key,labels:['Ya','Tidak']}))
 await request('/admin/questions',{subtest:'PK',category:cat.name,difficulty:'hard',difficulty_level:4,question:'Uji '+kind+' $\\frac{1}{2}$\n|Hari|Jumlah|\n|Senin|3|\n|Selasa|5|',explanation:'Penjelasan uji',question_type:kind,options,correct_answer:key,status:'active'},admin)
 }
 const config={subtest:'PK',category_ids:[cat.id],difficulty_levels:[4],question_count:4,duration_minutes:15}
 const s=await request('/user/practice/session',config)
 await h.goto(base+'/practice/session/'+s.session_id)
 await h.locator('math').first().waitFor()
 await h.getByRole('cell',{name:'Selasa'}).first().waitFor()
 await shot(h,'table')
 await btn(h,'Tandai').click()
 await h.context().setOffline(true)
 for(let i=0;i<4;i++){
 const kind=s.questions[i].question_type
 if(kind==='matrix'){
 await h.getByRole('radio',{name:'Ya',exact:true}).first().check()
 await h.getByRole('radio',{name:'Tidak',exact:true}).last().check()
 }else if(kind==='short')await h.getByLabel('Jawaban',{exact:true}).fill('0,50')
 else if(kind==='multi'){await h.getByRole('checkbox').first().check();await h.getByRole('checkbox').nth(2).check()}
 else await h.getByRole('radio').first().check()
 if(i===0){
 await h.waitForTimeout(550)
 await h.context().setOffline(false)
 await h.getByText('Jawaban tersimpan',{exact:true}).waitFor()
 await h.reload()
 await btn(h,'Ditandai').waitFor()
 }
 await h.getByText('Jawaban tersimpan',{exact:true}).waitFor()
 if(i<3)await h.getByRole('button',{name:/Berikutnya/}).click()
 }
 await h.setViewportSize({width:360,height:810})
 await btn(h,'Daftar soal').click()
 await shot(h,'drawer')
 await btn(h,'Tutup daftar').click()
 await btn(h,'Selesaikan latihan').click()
 let submissions=0
 h.on('request',r=>{if(r.method()==='PUT'&&r.url().includes('/complete'))submissions++})
 await btn(h,'Kumpulkan').last().click()
 await btn(h,'Lihat hasil').click()
 assert.equal((await request('/user/practice/session/'+s.session_id+'/result')).correct_count,4)
 await btn(h,'Review Jawaban').first().click()
 await h.locator('#review').waitFor()
 await h.getByLabel('Tutup hasil latihan').last().click()
 await h.waitForURL('**/practice')
 await h.goto(base+'/practice/session/'+s.session_id)
 await h.getByText('Kembali ke Latihan',{exact:true}).first().click()
 await h.waitForURL('**/practice')
 assert.equal(submissions,1)
 const plain=await request('/user/practice/session',{...config,aids:false})
 await h.goto(base+'/practice/session/'+plain.session_id)
 await btn(h,'Tandai').waitFor()
 assert.equal(await btn(h,'Kalkulator').count(),0)
 assert.equal(await btn(h,'Coretan').count(),0)
 await h.getByText('← Keluar').click()
 await btn(h,'Tetap di sini').click()
 await h.getByText('← Keluar').click()
 await btn(h,'Keluar').click()
 await h.waitForURL('**/practice')
 assert.deepEqual(errors,[])
 console.log('PASS mixed workspace, math, offline retry, reload, drawer, flags and no aids')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
