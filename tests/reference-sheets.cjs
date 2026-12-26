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
 await p.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
 p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 p.on('response',r=>{if(r.url().endsWith('/reference')&&r.status()>=400)errors.push(String(r.status()))})
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))errors.push(m.text().slice(0,90))})
 await p.goto(url)
 await p.locator('[type=email]').fill(name+'@example.test')
 await p.locator('[type=password]').fill(process.env.MATRIQ_TEST_PASSWORD.trim())
 await p.locator('button[type=submit]').click()
 if(url.endsWith('login'))await p.waitForURL('**/dashboard*')
 else await btn(p,'Saya siap').waitFor()
 return p
}
const tab=(p,n)=>btn(p.getByRole('group',{name:'Subtes',exact:true}),n)
async function shot(p,name){
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name)
 if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/tools-'+name+'.png'})
}
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
async function choose(p,name,option){
 await p.getByRole('combobox',{name,exact:true}).click()
 await p.getByRole('option',{name:option,exact:true}).click()
}
async function download(p,name){
 const [d]=await Promise.all([p.waitForEvent('download'),btn(p,name).click()])
 assert.match(d.suggestedFilename(),/\.xlsx$/)
 return fs.readFileSync(await d.path())
}
async function validate(p,buffer){
 await p.locator('input[type=file]').setInputFiles({name:'belajar.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer})
 await btn(p,'Validasi file').click()
}
async function remove(p,title){
 await btn(p,'Buka '+title).click()
 await btn(p,'Hapus').click()
 await btn(p,'Ya, hapus').click()
 await p.getByText('Perubahan tersimpan.').waitFor()
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const [role,width] of [['admin',1366],['tutor',360]]){
 const p=await login(b,role,width)
 for(const [kind,label,subject] of [['formula','Rumus','PK'],['word','Kamus','PU']]){
 const title='Materi uji '+role+' '+kind+' '+Date.now()
 const open=()=>btn(p,'Impor '+label).click()
 const modal=p.getByRole('dialog')
 await p.goto(base+'/tools?tab='+kind)
 await tab(p,subject).click()
 await open()
 await shot(p,'import-'+role+'-'+kind)
 await download(p,'Template kosong')
 const sample=await download(p,'Template dengan contoh')
 const buffer=execFileSync('python',['-c',`
import sys,io,openpyxl
b=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read()))
s=b.worksheets[0]
assert s['B2'].value==sys.argv[1]
s['A2']='IMPORT'
s['E2']=sys.argv[2]
out=io.BytesIO()
b.save(out)
sys.stdout.buffer.write(out.getvalue())
`,subject,title],{input:sample})
 const drop=await p.evaluateHandle(bytes=>{
   const data=new DataTransfer()
   data.items.add(new File([new Uint8Array(bytes)],'contoh.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
   return data
 },Array.from(sample))
 const zone=modal.getByText('Tarik file Excel ke sini')
 await zone.dispatchEvent('dragover',{dataTransfer:drop})
 await zone.dispatchEvent('drop',{dataTransfer:drop})
 await drop.dispose()
 await btn(p,'Validasi file').click()
 await p.getByText(/Belum ada materi untuk diimpor/).waitFor()
 await btn(p,'Ganti file').click()
 await validate(p,buffer)
 await btn(p,'Impor 1 draf').click()
 await btn(p,'Selesai').click()
 await btn(p,'Buka '+title).click()
 await btn(p,'Edit').click()
 const meaning=modal.getByLabel(kind==='formula'?'Penjelasan konsep':'Arti',{exact:true})
 await meaning.fill('Penjelasan setelah revisi')
 await btn(modal,'Simpan').click()
 await btn(p,'Ekspor '+label).click()
 await modal.getByText(/materi akan diekspor/).waitFor()
 assert.equal(await modal.locator('select').first().inputValue(),subject)
 await choose(p,'Subtes ekspor','Seluruh subtes')
 await choose(p,'Status publikasi','Draf')
 await choose(p,'Kategori ekspor',kind==='formula'?'PK · Statistika':'PU · Istilah logika')
 await modal.getByText('1 materi akan diekspor').waitFor()
 await shot(p,'export-'+role+'-'+kind)
 const exported=await download(p,'Ekspor')
 await open()
 await validate(p,exported)
 await p.getByText(/kolom title/).waitFor()
 await btn(p,'Batal').click()
 await remove(p,title)
 await open()
 await validate(p,exported)
 await btn(p,'Impor 1 draf').click()
 await btn(p,'Selesai').click()
 await btn(p,'Buka '+title).click()
 await p.getByText('Penjelasan setelah revisi',{exact:true}).waitFor()
 await btn(p,'Kembali ke daftar').click()
 await remove(p,title)
 if(kind==='formula'){
   const activeTitle=title+' active'
   const active=execFileSync('python',['-c',`
import sys,io,openpyxl
b=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read()))
s=b.worksheets[0]
assert {'PPU','PBM','LIP','LBE'} <= {row[0] for row in b['Kategori'].values}
s['B2']='LIP'
s['D2']='SAINTEK · Sains dan Teknologi'
s['E2']=sys.argv[1]
s['X2']='active'
out=io.BytesIO()
b.save(out)
sys.stdout.buffer.write(out.getvalue())
`,activeTitle],{input:buffer})
   await open()
   await validate(p,active)
   if(role==='admin'){
     await btn(p,'Impor dan terbitkan 1 materi').click()
     await btn(p,'Selesai').click()
     await remove(p,activeTitle)
   }else{
     await modal.getByText(/kolom status/).waitFor()
     await btn(p,'Batal').click()
   }
 }
 console.log('PASS',role,kind,'templates, preview, edit, count, filters, duplicate, reimport')
 }
 await p.context().close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
