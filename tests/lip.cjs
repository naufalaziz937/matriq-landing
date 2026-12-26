// Only run against the temporary tables in the isolated browser fixture.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const base='http://localhost:3000'
const errors=[]
const btn=(p,name)=>p.getByRole('button',{name,exact:true})
async function login(b,name,width,url=base+'/login'){
 const context=await b.newContext({viewport:{width,height:880},permissions:['clipboard-read','clipboard-write'],hasTouch:true})
 const p=await context.newPage()
 p.setDefaultTimeout(16000)
 await p.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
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
async function seed(){
 const api='http://127.0.0.1:8001/api'
 const headers={'Content-Type':'application/json'}
 const post=async(path,data)=>{
  const response=await fetch(api+path,{method:'POST',headers,body:JSON.stringify(data)})
  assert(response.ok,path+' '+response.status)
  return (await response.json()).data
 }
 const login=await post('/auth/login',{email:'admin@example.test',password:process.env.MATRIQ_TEST_PASSWORD.trim()})
 headers.Authorization='Bearer '+login.token
 const payload={subtest:'LIP',category:'SAINTEK · Biologi',difficulty:'medium',difficulty_level:2,status:'active',explanation:'Uji bacaan.',options:Array.from('ABCDE',key=>({key,text:key})),correct_answer:'A',question_type:'multiple_choice'}
 for(let i=0;i<2;i++)await post('/admin/questions',{...payload,question:'Tinjau bacaan LIP '+i})
}
async function pick(p,name,value){
 await p.getByRole('combobox',{name,exact:true}).click()
 await p.getByRole('option',{name:value,exact:true}).click()
}
async function run(){
 await seed()
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await login(b,'admin',1366)
 await p.goto(base+'/question-bank')
 await pick(p,'Filter subtes','Literasi Ilmu Pengetahuan')
 await pick(p,'Kelompok LIP','Saintek · Sains dan Teknologi')
 await p.getByLabel('Cari soal',{exact:true}).fill('Tinjau bacaan LIP')
 await btn(p,'Pilih semua 2 soal sesuai filter').click()
 await pick(p,'Topik tujuan','SOSHUM · Pendidikan')
 await shot(p,'lip-bank')
 await btn(p,'Kelompokkan').click()
 await p.getByText('Kelompokkan 2 soal?').waitFor()
 await btn(p,'Kelompokkan').last().click()
 await p.getByText(/2 soal diperbarui/).waitFor()
 for(const [page,path] of [[p,'/question-bank/create'],[await login(b,'tutor',390),'/my-questions/create']]){
  await page.goto(base+path)
  await page.locator('form select').first().selectOption({label:'Literasi Ilmu Pengetahuan'},{force:true})
  await pick(page,'Kelompok LIP','Saintek · Sains dan Teknologi')
  await page.locator('form select option').filter({hasText:'Biologi'}).first().waitFor({state:'attached'})
  assert.equal(await page.locator('form select option').filter({hasText:/^Pendidikan$/}).count(),0)
  await shot(page,'lip-form-'+page.viewportSize().width)
 }
 const tutor=await login(b,'tutor',390)
 await tutor.goto(base+'/my-questions')
 await pick(tutor,'Filter subtes','Literasi Ilmu Pengetahuan')
 await pick(tutor,'Kelompok LIP','Soshum · Sosial dan Humaniora')
 await tutor.getByLabel('Cari soal saya').fill('Tinjau bacaan LIP')
 await tutor.getByText('Tidak ada soal yang cocok').waitFor()
 await shot(tutor,'lip-tutor-filter')
 const u=await login(b,'siswa',360)
 await u.goto(base+'/practice/configure/LIP')
 await u.getByRole('button',{name:/Soshum 2 soal aktif/}).click()
 await u.getByText('Pendidikan',{exact:true}).waitFor()
 assert.equal(await u.getByText('Biologi',{exact:true}).count(),0)
 await shot(u,'lip-user')
 await u.getByRole('button',{name:/Saintek/}).click()
 await u.getByText('Biologi',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS LIP browser, admin bulk, two forms and mobile practice')
 } finally {await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
