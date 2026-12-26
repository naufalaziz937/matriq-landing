// Run on the production Nuxt build against the local isolated Rust browser fixture with MATRIQ_ROOMS and MATRIQ_QUIZ_BANK.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base='http://localhost:3000'
const errors=[]
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function login(b,name,width,url=base+'/login'){
 const p=await b.newPage({viewport:{width,height:880},permissions:['clipboard-read','clipboard-write']})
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
 if(url.endsWith('login'))await p.waitForURL('**/dashboard')
 else await btn(p,'Saya siap').waitFor()
 return p
}
async function shot(p,name){
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow')
 if(process.env.ROOM_SHOTS)await p.screenshot({path:'../Audit-Matriq/room-'+name+'.png',fullPage:true})
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const h=await login(b,'siswa',1280)
 const api='http://localhost:8001/api'
 const post=async(path,data,token)=>{
 const response=await h.request.post(api+path,{data,headers:token?{Authorization:'Bearer '+token}:{}})
 assert(response.ok(),path+' '+response.status())
 return (await response.json()).data
 }
 const token=async account=>(await post('/auth/login',{email:account+'@example.test',password:process.env.MATRIQ_TEST_PASSWORD.trim()})).token
 const admin=await token('admin'),student=await token('siswa')
 const room=body=>post('/user/rooms',body,student)
 const source=(await room({op:'catalog'})).materials.find(x=>x.mode==='practice'&&x.subject==='PK')
 const opts=Array.from('ABCDE',key=>({key,text:'Pilihan '+key}))
 for(const [kind,key] of Object.entries({short:'1/2',matrix:'AB',multi:'AC'})){
 const options=kind==='short'?[{format:'fraction'}]:kind==='matrix'?[{...opts[0],labels:['Sesuai','Tidak sesuai']},opts[1]]:opts
 await post('/admin/questions',{question:'Uji '+kind+' $\\frac{1}{2}$',subtest:'PK',category:source.topic,difficulty:'hard',difficulty_level:4,question_type:kind,options,correct_answer:key,explanation:'Pembahasan setelah pertandingan',status:'active'},admin)
 }
 const {code}=await room({op:'create',nonce:require('node:crypto').randomUUID(),config:{...source,difficulty:4,count:3,seconds:300}})
 const url=base+'/play?room='+code
 await h.goto(url)
 const guests=[]
 for (const [i,w] of [320,375,768,1024].entries()){
 const p=await login(b,'pemain'+(i+2),w,url)
 guests.push(p)
 await btn(p,'Saya siap').click()
 }
 await h.getByText('5/5',{exact:true}).waitFor()
 await shot(h,'full')
 await btn(h,'Mulai pertandingan').click()
 const players=[h,...guests]
 await Promise.all(players.map(async p=>{
 await p.locator('.room-page math').first().waitFor()
 for(let i=0;i<3;i++){
 await p.getByText('Soal '+(i+1)+' dari 3',{exact:true}).waitFor()
 const field=p.locator('.ut-answer')
 const legend=await field.locator('legend').innerText()
 if(legend==='Isian singkat'){
 await field.getByLabel('Jawaban',{exact:true}).fill('0,5')
 if(p===h){
 await p.reload()
 await field.getByLabel('Jawaban',{exact:true}).waitFor()
 assert.equal(await field.getByLabel('Jawaban',{exact:true}).inputValue(),'0,5')
 }
 }else if(legend.startsWith('Pilih semua')){
 await field.getByRole('checkbox').first().check()
 await field.getByRole('checkbox').nth(2).check()
 }else{
 await field.getByRole('radio').first().check()
 assert(await btn(p,'Kunci jawaban').isDisabled())
 await field.getByRole('radio').last().check()
 if(p===guests[0])await shot(p,'matrix')
 }
 await btn(p,'Kunci jawaban').click()
 }
 await p.locator('.podium').waitFor()
 assert.equal(await p.locator('.room-page article').filter({hasText:'3 benar'}).count(),5)
 await p.getByText('Soal 1 · Benar',{exact:true}).click()
 await p.getByText('Pembahasan setelah pertandingan',{exact:true}).first().waitFor()
 }))
 await shot(guests[0],'five')
 assert.deepEqual(errors,[])
 console.log('PASS five Chrome sessions, three formats, LaTeX, refresh drafts, validation, live rankings and review')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
