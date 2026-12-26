// Local Chrome, real login. Intercept only the two story endpoints for the visual matrix.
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
 if(process.env.TOOLS_SHOTS)await p.screenshot({path:'../Audit-Matriq/tools-'+name+'.png',fullPage:name!=='strict'&&name!=='story'})
}
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await login(b,'siswa',1366)
 const codes=['PK','PM','PU','PPU','PBM','LBI','LBE']
 const scenes=['days','answered','minutes','rhythm','streak','top','strong','growth','tough','quiz','games','accuracy','personality']
 const keys=['intro',...scenes.flatMap(s=>s==='top'?['guess','hold','reveal','ranking']:s),'end']
 let stats
 await p.route('**/user/campaign',r=>r.fulfill({json:{data:{rows:[{id:101,title:'Jejak belajar',description:'Masih ingat soal pertamamu?',scenes,from:1767225600000,until:1798675200000}]}}}))
 await p.route('**/user/wrapped',r=>r.fulfill({json:{data:stats}}))
 const open=()=>p.goto(base+'/wrapped?campaign=101')
 const scene=k=>p.locator('[data-scene="'+k+'"]').waitFor()
 const right=()=>p.keyboard.press('ArrowRight')
 await p.emulateMedia({reducedMotion:'reduce'})
 for(const [i,[width,height]] of [[360,800],[390,844],[430,932],[768,1024],[1366,768],[1440,900],[1920,1080]].entries()){
   const sub=codes[i]==='LBI'?'LIP':codes[i]
   stats={days:18,first:'2026-01-01',answered:111,hits:76,runs:20,streak:3,minutes:149,sessions:6,quiz:6,games:4,podiums:2,perfect:1,wins:1,
   zone:'Asia/Jakarta',rhythm:{period:'Pagi',n:10},strong:sub,
   growth:{subject:sub,n1:20,n2:31,before_pct:50,after_pct:96.8},tough:{subject:sub,topic:'Perbandingan senilai dan berbalik nilai',wrong:11,n:51},
   subjects:codes.map((subject,j)=>({subject,n:i===j?51:10,hits:i===j?40:6}))}
   await p.setViewportSize({width,height})
   await open()
   for(const k of keys){
     await scene(k)
     await p.waitForTimeout(55)
     const dims=await p.locator('.shot').last().evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
     assert(dims.every(n=>n<=2),[width,k,dims].join(' '))
     if(k==='reveal'){
       assert.equal(await p.locator('.collect strong').innerText(),sub)
       await shot(p,'hero-'+sub)
       await btn(p,'Balik kartu').click()
       await p.locator('.detail').waitFor()
     }
     if(i===0&&['intro','ranking','guess','personality','end'].includes(k))await shot(p,'visual-'+k)
     if(k==='guess')await p.locator('.fan button').first().click()
     else if(k==='hold')await btn(p,'Buka langsung').click()
     else if(k!=='end')await right()
   }
 }
 await p.setViewportSize({width:390,height:844})
 await p.emulateMedia({reducedMotion:'no-preference'})
 await open()
 await btn(p,'Mulai cerita').click()
 await scene('days')
 await scene('answered')
 await btn(p,'Jeda animasi').click()
 await p.keyboard.press('ArrowLeft')
 await scene('days')
 await p.reload()
 await scene('days')
 await btn(p,'Jeda animasi').click()
 await p.mouse.move(310,310);await p.mouse.down();await p.mouse.move(50,310);await p.mouse.up()
 await scene('answered')
 for(let j=0;j<4;j++)await right()
 await scene('guess')
 await btn(p,'LBE · Literasi Bahasa Inggris').click()
 await btn(p,'Lanjutkan animasi').click()
 await p.waitForTimeout(700)
 await p.locator('.sealed').hover()
 await p.mouse.down();await p.waitForTimeout(500);await p.mouse.up()
 assert(await p.locator('progress').evaluate(e=>e.value>0&&e.value<1))
 await p.waitForTimeout(550)
 await p.mouse.down();await scene('reveal');await p.mouse.up()
 await p.waitForTimeout(1500)
 await shot(p,'animated')
 await btn(p,'Simpan kartu').click()
 await p.locator('dialog canvas').waitFor()
 await btn(p,'Unduh PNG').waitFor()
 const fingerprint=()=>p.locator('.poster canvas').evaluate(c=>c.toDataURL())
 const original=await fingerprint()
 await p.locator('.poster summary').click()
 for(const input of await p.locator('.poster details input:checked').all().then(rows=>rows.reverse()))await input.uncheck()
 assert.notEqual(await fingerprint(),original)
 assert.equal(await p.locator('.poster input:checked').count(),0)
 await p.keyboard.press('Escape')
 await p.locator('dialog.poster').waitFor({state:'hidden'})
 await p.getByRole('link',{name:'Tutup Wrapped'}).click()
 await p.waitForURL('**/dashboard*')
 assert.deepEqual(errors,[])
 console.log('PASS seven themes, all scenes, motion, restore, swipe, hold, flip, preview, close')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
