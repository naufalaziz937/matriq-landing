const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const {login,visit,button,errors}=require('./community.cjs')
const assert=require('node:assert/strict')
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const tutor=await login(b,'tutor',1280)
 assert.equal(await tutor.locator('.admin-icon').count(),0)
 const request=async(p,path,body)=>p.evaluate(async ({path,body})=>{
 const res=await fetch('http://localhost:8001/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error(path+' '+res.status)
 return (await res.json()).data
 },{path,body})
 const category=(await request(tutor,'question-materials/categories?subtest=PK')).at(-1).name
 await request(tutor,'tutor/questions',{question:'Uji moderasi '+crypto.randomUUID(),category,subtest:'PK',difficulty_level:2,difficulty:'medium',status:'review',options:[...'ABCDE'].map(key=>({key,text:'Opsi '+key})),correct_answer:'A',explanation:'Opsi A benar.'})
 const p=await login(b,'admin',1366)
 p.setDefaultTimeout(22000)
 const send=button(p,'Kirim notifikasi'),bell=button(p,'Buka notifikasi'),shield=p.getByRole('link',{name:'Moderasi Konten'})
 const lit=async loc=>{await p.waitForTimeout(450);return loc.evaluate(el=>getComputedStyle(el).backgroundColor==='rgb(255, 196, 67)')}
 await shield.locator('.admin-dot').waitFor()
 assert.equal(await p.locator('aside a[href="/moderation"]').count(),0)
 await shield.click()
 await p.waitForURL('**/moderation')
 assert(await lit(shield))
 await button(p,'Setujui').waitFor()
 while(await p.getByRole('button',{name:'Setujui',exact:true}).count()){
 const n=await p.getByRole('button',{name:'Setujui',exact:true}).count()
 await button(p,'Setujui').click()
 await p.waitForFunction(n=>[...document.querySelectorAll('main button')].filter(b=>b.textContent.trim()==='Setujui').length<n,n)
 }
 await shield.locator('.admin-dot').waitFor({state:'detached'})
 console.log('PASS real tutor queue and approval')
 const message={op:'save',mode:'now',audience:'role',target:1,title:'Pembaruan fitur',message:'Materi baru tersedia untuk pengajar.',nonce:crypto.randomUUID(),category:'Feature Update',icon:'Bell',priority:'Penting'}
 await request(p,'admin/broadcasts',message)
 await request(p,'admin/broadcasts',{...message,mode:'draft',title:'Panduan',category:'Maintenance',nonce:crypto.randomUUID()})
 await request(p,'admin/broadcasts',{...message,mode:'schedule',scheduled:new Date(Date.now()+86400000).toISOString(),title:'Info',category:'Achievement',nonce:crypto.randomUUID()})
 await visit(p,'/broadcasts')
 await bell.locator('.admin-dot').waitFor()
 await bell.click()
 assert(await lit(bell))
 await bell.locator('.admin-dot').waitFor()
 await p.keyboard.press('Escape')
 await p.waitForTimeout(400)
 assert(!await lit(bell))
 await send.click()
 await p.locator('dialog.compose').waitFor()
 assert(await lit(send))
 await p.keyboard.press('Escape')
 await p.waitForTimeout(300)
 assert(!await lit(send))
 for(const width of [1366,768,375]){
 await p.setViewportSize({width,height:850})
 for(const theme of ['Terang','Gelap']){
 await button(p,'Buka menu profil').click()
 await button(p,theme).click()
 await p.keyboard.press('Escape')
 await p.waitForTimeout(450)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await p.screenshot({path:'.artifacts/community-test/broadcast-'+width+theme+'.png'})
 }
 }
 await button(p,'Detail').click()
 await p.locator('dialog[open]').waitFor()
 await button(p,'Tutup detail').click()
 await p.getByRole('combobox',{name:'Status',exact:true}).click()
 await p.getByRole('option',{name:'Draft',exact:true}).click()
 await p.waitForFunction(()=>document.querySelectorAll('main article').length===1)
 await p.getByText(/Estimasi 1 penerima/).first().waitFor()
 await visit(p,'/inbox')
 assert(await lit(bell))
 assert.deepEqual(errors,[])
 console.log('PASS active colors, unread badge, composer, detail, filter and inbox')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
