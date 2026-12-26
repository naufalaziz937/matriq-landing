// Only run against the local isolated Rust fixture. Writes questions into the disposable test session.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base=process.env.BASE_URL||'http://localhost:3000'
const errors=[]
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function login(b,name,width,url=base+'/login'){
 const context=await b.newContext({viewport:{width,height:880},permissions:['clipboard-read','clipboard-write'],hasTouch:true})
 const p=await context.newPage()
 p.setDefaultTimeout(16000)

 await p.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))errors.push(m.text().slice(0,120))})
 await p.goto(url)
 await p.locator('[type=email]').fill(name+'@example.test')
 await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD.trim())
 await p.locator('button[type=submit]').click()
 if(url.endsWith('login'))await p.waitForURL('**/dashboard*')
 else await btn(p,'Saya siap').waitFor()
 return p
}
const labels={PU:'Penalaran Umum',PK:'Pengetahuan Kuantitatif',LIP:'Literasi Ilmu Pengetahuan',PBM:'Pemahaman Bacaan dan Menulis',PM:'Penalaran Matematika'}
async function check(b,role){
 const p=await login(b,role,role==='admin'?1366:390)
 const path=base+(role==='admin'?'/question-bank':'/my-questions')
 const endpoint='http://localhost:8001/api/'+role+'/questions'
 const combo=name=>p.getByRole('combobox',{name,exact:true})
 const requests=[]
 p.on('request',r=>{
   if(r.url().startsWith(endpoint+'?'))requests.push(Object.fromEntries(new URL(r.url()).searchParams))
 })
 async function list(action){
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().startsWith(endpoint+'?')),action()])
   assert.equal(res.status(),200)
   return res.json()
 }
 async function choose(name,label){
   await combo(name).click()
   await p.getByRole('option',{name:label,exact:true}).click()
 }
 const set=(name,label)=>list(()=>choose(name,label))
 const subject=code=>set('Filter subtes',labels[code])
 const group=label=>set('Kelompok LIP',label)
 const category='Filter kategori'
 const first=p.waitForRequest(r=>r.url().startsWith(endpoint+'?'))
 await list(()=>p.goto(path))
 const auth=(await first).headers().authorization
 const marker='Filter '+role+' '+Date.now()
 for(let i=0;i<12;i++){
   const body={question_type:'multiple_choice',subtest:'LIP',category:i===11?'SOSHUM · Pendidikan':'SAINTEK · Biologi',difficulty:'medium',difficulty_level:2,explanation:'Lihat bukti di teks.',status:'draft',correct_answer:'A',options:Array.from('ABCDE',key=>({key,text:key})),question:marker+' nomor '+i}
   const res=await p.request.post(endpoint,{headers:{Authorization:auth},data:body})
   assert.equal(res.status(),201)
 }
 const topics=await p.request.get('http://localhost:8001/api/question-materials/categories?subtests=PU,PK,LIP,PBM,PM',{headers:{Authorization:auth}})
 const {data}=await topics.json()
 async function verify(code,scope='',categoryId=undefined){
   const filter=requests.at(-1)
   assert.equal(filter.subtest,code)
   assert.equal(filter.page,'1')
   assert.equal(filter.lip_group,scope||undefined)
   assert.equal(filter.category,categoryId)
   assert.equal(await combo('Kelompok LIP').count(),code==='LIP'?1:0)
   if(code==='LIP'&&!scope)assert.match(await combo('Kelompok LIP').innerText(),/Semua kelompok/)
   const expected=data.filter(c=>c.subtest===code&&(!scope||c.name.startsWith(scope+' · '))).map(c=>c.name)
   if(expected.length){
     await combo(category).click()
     assert.deepEqual((await p.getByRole('option').allInnerTexts()).slice(1).map(x=>x.replace(/\s*✓$/,'')),expected)
     await p.keyboard.press('Escape')
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 for(const code of ['PU','LIP','PU','LIP','PK','LIP','PBM','PM','LIP']){
   await subject(code)
   await verify(code)
   if(code==='LIP')await set(category,'SAINTEK · Biologi')
 }
 const categoryId=requests.at(-1).category
 assert(categoryId)
 await list(()=>p.reload())
 await combo('Kelompok LIP').waitFor()
 await verify('LIP','',categoryId)
 await group(/Saintek/)
 await verify('LIP','SAINTEK')
 await set(category,'SAINTEK · Biologi')
 await set('Filter kesulitan','Intermediate')
 await set('Filter bentuk soal','Pilihan Ganda Sederhana')
 await set('Filter status','Draft')
 const result=await list(()=>p.getByRole('searchbox',{name:role==='admin'?'Cari soal':'Cari soal saya',exact:true}).fill(marker))
 assert.equal(result.pagination.total,11)
 assert(result.data.every(x=>x.category==='SAINTEK · Biologi'))
 await btn(p,'Halaman berikutnya').evaluate(el=>el.scrollIntoView({block:'center'}))
 await list(()=>btn(p,'Halaman berikutnya').click())
 assert.equal(requests.at(-1).page,'2')
 const social=await group(/Soshum/)
 assert.equal(social.pagination.total,1)
 assert.equal(social.data[0].category,'SOSHUM · Pendidikan')
 await verify('LIP','SOSHUM')
 await set(category,'SOSHUM · Pendidikan')
 await group(/Semua kelompok/)
 await verify('LIP')
 await group(/Saintek/)
 await subject('PU')
 await verify('PU')
 await list(()=>btn(p,'Reset filter').click())
 assert.deepEqual(Object.keys(requests.at(-1)).sort(),['limit','page','sort'])
 assert.equal(requests.at(-1).sort,'newest')
 let release
 const gate=new Promise(resolve=>{release=resolve})
 await p.route(endpoint+'?**',async r=>{
   if(new URL(r.request().url()).searchParams.get('subtest')==='PK')await gate
   await r.continue()
 })
 const slow=p.waitForResponse(r=>r.url().startsWith(endpoint+'?')&&r.url().includes('subtest=PK'))
 await choose('Filter subtes',labels.PK)
 await subject('LIP')
 await list(()=>p.getByRole('searchbox',{name:role==='admin'?'Cari soal':'Cari soal saya',exact:true}).fill(marker))
 release()
 await (await slow).finished()
 await p.getByText(marker+' nomor 11',{exact:false}).first().waitFor()
 await verify('LIP')
 assert(!requests.some(r=>r.subtest!=='LIP'&&'lip_group' in r))
 console.log('PASS',role,'cascade, reload, category scopes, pagination, combined filters, reset, delayed response')
 await p.goto(base+'/quiz')
 await btn(p,'Buat Quiz').click()
 await choose('Subtes','LIP')
 await choose('Kelompok LIP',/Saintek/)
 await choose('Subtes','PU')
 assert.equal(await combo('Kelompok LIP').count(),0)
 await choose('Subtes','LIP')
 assert.equal(await combo('Kelompok LIP').innerText(),'Belum Dikategorikan')
 console.log('PASS',role,'quiz group cleared after switching subjects')
 await p.context().close()
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
   for(const role of ['admin','tutor'])await check(b,role)
   assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
