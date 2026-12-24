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
 const h=await login(b,'siswa',1366)
 await h.goto(base+'/tools')
 await btn(h,'Buka Perubahan persentase').click()
 assert.equal(await h.locator('output').last().innerText(),'25%')
 await shot(h,'formula')
 await h.getByRole('link',{name:'Kamus UTBK'}).first().click()
 await h.getByRole('searchbox').last().fill('resiko')
 await btn(h,'Buka risiko').click()
 await h.getByText('Tidak baku',{exact:true}).waitFor()
 await h.setViewportSize({width:360,height:760})
 await shot(h,'term')
 await btn(h,'Simpan ke koleksi').click()
 await btn(h,'Hapus dari koleksi').waitFor()
 await h.getByRole('link',{name:'Koleksi Saya'}).first().click()
 await h.getByRole('link',{name:'Buka materi'}).click()
 await btn(h,'Hapus dari koleksi').click()
 await btn(h,'Simpan ke koleksi').waitFor()
 await h.getByRole('link',{name:'Koleksi Saya'}).first().click()
 await h.getByText('Belum ada hasil.',{exact:false}).waitFor()
 for(const role of ['tutor','admin']){
 const p=await login(b,role,820)
 await p.goto(base+'/tools')
 await btn(p,'Tambah rumus').click()
 await p.getByLabel('Judul').fill('Uji rumus')
 await btn(p,'²').click()
 await btn(p,'Batal').click()
 const download=p.waitForEvent('download')
 await btn(p,'Unduh template').click()
 assert.match((await download).suggestedFilename(),/xlsx$/)
 await shot(p,role)
 }
 assert.deepEqual(errors,[])
 console.log('Study companion browser checks passed')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
