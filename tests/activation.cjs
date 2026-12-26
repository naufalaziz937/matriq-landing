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
 const category=(await (await fetch(api+'/admin/questions?subtest=PK',{headers})).json()).data[0].category
 const payload={category,subtest:'PK',difficulty:'hard',difficulty_level:4,status:'draft',explanation:'Penjelasan uji.',options:Array.from('ABCDE',key=>({key,text:key})),correct_answer:'A'}
 for(let i=0;i<12;i++)await post('/admin/questions',{...payload,question:'Soal cek massal '+i,question_type:'multiple_choice'})
 await post('/admin/questions',{...payload,question:'Soal cek massal lain',question_type:'multi',correct_answer:'AB'})
}
async function filter(p,name,value){
 await p.getByRole('combobox',{name:'Filter '+name}).click()
 await p.getByRole('option',{name:value,exact:true}).click()
}
async function run(){
 await seed()
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await login(b,'admin',1366)
 let requests=0
 p.on('request',r=>{if(r.method()==='PUT'&&r.url().endsWith('/admin/questions/bulk'))requests++})
 await p.goto(base+'/question-bank')
 await filter(p,'bentuk soal','Pilihan Ganda Sederhana')
 await filter(p,'status','Draft')
 const all=btn(p,'Pilih semua 12 soal sesuai filter')
 await all.waitFor()
 const one=p.getByRole('checkbox',{name:/^Pilih soal /}).first()
 await one.check()
 await p.getByText('1 soal dipilih',{exact:true}).waitFor()
 await p.getByText('Pilih halaman ini',{exact:true}).click()
 await p.getByText('10 soal dipilih',{exact:true}).waitFor()
 await all.click()
 await btn(p,'Halaman berikutnya').click()
 await p.getByText(/Menampilkan 11/).waitFor()
 assert(await one.isChecked())
 await shot(p,'bulk-desktop')
 await btn(p,'Aktifkan').click()
 await p.getByText('Aktifkan 12 soal?',{exact:true}).waitFor()
 await btn(p,'Aktifkan').last().click()
 await p.getByText(/12 soal diperbarui/).waitFor()
 await btn(p,'Tutup').first().click()
 await p.setViewportSize({width:360,height:800})
 await filter(p,'status','Aktif')
 await p.getByLabel('Cari soal',{exact:true}).fill('Soal cek massal')
 await all.click()
 await shot(p,'bulk-mobile')
 await btn(p,'Nonaktifkan').click()
 await p.getByText('Nonaktifkan 12 soal?',{exact:true}).waitFor()
 await btn(p,'Nonaktifkan').last().click()
 await p.getByText(/12 soal diperbarui/).waitFor()
 assert.equal(requests,2)
 assert.deepEqual(errors,[])
 console.log('PASS: desktop and mobile, individual, page, across pages, dialogs, two bulk requests')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
