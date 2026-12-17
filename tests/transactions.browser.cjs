// Use only the session-private API from backend-rust/tests/isolated.rs.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base='http://localhost:3000',api='http://localhost:8001/api'
const password=process.env.MATRIQ_TEST_PASSWORD
assert(password)
const tag=crypto.randomUUID().slice(0,8)
async function run(browser,role) {
  const p=await browser.newPage({viewport:{width:1440,height:960}})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.name))
  p.on('response',r=>{if(r.status()>=500)errors.push(new URL(r.url()).pathname)})
  await p.route('**/*',r=>[base,'http://localhost:8001'].includes(new URL(r.request().url()).origin)?r.continue():r.abort())
  const visit=async path=>{await p.goto(base+'/'+path,{waitUntil:'networkidle'});assert.equal(new URL(p.url()).pathname,'/'+path)}
  const button=(name,root=p)=>root.getByRole('button',{name,exact:true}).first()
  const dialog=p.locator('[role=dialog]:visible,[role=alertdialog]:visible').last()
  const write=async(method,path,trigger)=>{
    const [r]=await Promise.all([p.waitForResponse(r=>r.request().method()===method && r.url().startsWith(api) && path.test(new URL(r.url()).pathname)),trigger()])
    assert(r.ok(),method+' '+path+' '+r.status())
    return (await r.json()).data
  }
  async function check(name,fn){
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
    try{await fn();console.log('PASS',role,name)}
    catch(e){console.error('FAIL',role,name,e.message.slice(0,260),await p.locator('main button:visible,[role=dialog] button:visible').allTextContents().then(v=>v.slice(-9).map(s=>s.trim().slice(0,25))));process.exitCode=1}
  }
  try {
    await visit('login')
    await p.locator('input[type=email]').fill(role+'@example.test')
    await p.locator('input[type=password]').fill(password)
    await p.locator('button[type=submit]').click()
    await p.waitForURL('**/dashboard')
    const id=await p.evaluate(()=>JSON.parse(localStorage.user).user_id)
    assert(id>=100000&&id<=100002,'Requires fresh session-private fixtures')
    if(role==='admin'){
      await check('users',async()=>{
        await visit('users')
        await button('Tambah User').click()
        const name='QA '+tag
        await dialog.getByLabel(/Nama Lengkap/).fill(name)
        await dialog.locator('input[type=email]').fill(tag+'@example.test')
        await dialog.locator('input[type=password]').fill(crypto.randomUUID())
        await write('POST',/\/admin\/users$/,()=>button('Buat User').click())
        await button('Edit '+name).click()
        await dialog.getByLabel(/Nama Lengkap/).fill(name+' edit')
        await write('PUT',/\/admin\/users\/\d+$/,()=>button('Simpan Perubahan').click())
        await p.reload({waitUntil:'networkidle'})
        await button('Hapus '+name+' edit').click()
        await write('DELETE',/\/admin\/users\/\d+$/,()=>button('Hapus User').click())
        await p.reload({waitUntil:'networkidle'})
        assert.equal(await button('Edit '+name+' edit').count(),0)
      })
      await check('export',async()=>{
        await visit('reports')
        await button('Ekspor data').click()
        const [file]=await Promise.all([p.waitForEvent('download'),button('Unduh laporan').click()])
        assert.match(file.suggestedFilename(),/\.(xlsx|csv)$/)
        assert(fs.statSync(await file.path()).size>50)
      })
    }
    if(role==='siswa'){
      await check('recap',async()=>{
        await visit('tryout-recap/create')
        await p.getByRole('combobox').first().click()
        await p.getByRole('option',{name:'Ruangguru',exact:true}).click()
        await p.getByLabel(/Nama Tryout/).fill('Rekap '+tag)
        await p.locator('main input[type=number]').last().fill('623')
        const row=await write('POST',/\/tryout-recap$/,()=>button('Simpan Rekap').click())
        await p.waitForURL('**/tryout-recap')
        await p.getByLabel('Edit rekap '+row.recap_id).click()
        const score=p.locator('main input[type=number]').last()
        assert.equal(Number(await score.inputValue()),623)
        await score.fill('725')
        const changed=await write('PUT',/\/tryout-recap\/\d+$/,()=>button('Simpan Rekap').click())
        assert.equal(Number(changed.total_score),725)
        await p.waitForURL('**/tryout-recap')
        await button('Hapus rekap '+row.recap_id).click()
        await write('DELETE',/\/tryout-recap\/\d+$/,()=>button('Hapus',dialog).click())
        await p.reload({waitUntil:'networkidle'})
        assert.equal(await p.getByLabel('Edit rekap '+row.recap_id).count(),0)
      })
    }else await check('import-'+role,async()=>{
      await visit(role==='admin'?'question-bank':'my-questions')
      await button('Import Excel').click()
      const [file]=await Promise.all([p.waitForEvent('download'),button('Unduh Template').click()])
      await dialog.locator('input[type=file]').setInputFiles({name:'soal.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:fs.readFileSync(await file.path())})
      const preview=await write('POST',/\/questions\/import\/validate$/,()=>button('Parse & Validasi').click())
      assert.equal(preview.invalid,0)
      assert(preview.valid>0)
      await button('Import '+preview.valid+' Soal').click()
      const result=await write('POST',/\/questions\/import$/,()=>button('Import Soal').click())
      assert.equal(result.success.length,preview.valid)
    })
    if(role==='siswa'){
      await check('profile',async()=>{
        await visit('profile')
        await button('Edit Profil').click()
        await dialog.getByLabel(/^Nama/).fill('Siswa '+tag)
        await write('PUT',/\/profile$/,()=>button('Simpan',dialog).click())
        await p.reload({waitUntil:'networkidle'})
        await p.locator('main').getByText('Siswa '+tag,{exact:true}).first().waitFor()
      })
      await check('agenda',async()=>{
        await visit('study-plan')
        await button('Tambah Jadwal').click()
        const title=dialog.locator('input[required]').first()
        await title.fill('Agenda '+tag)
        await write('POST',/\/study-plan$/,()=>button('Simpan Jadwal').click())
        await p.getByText('Agenda '+tag,{exact:true}).first().click()
        await button('Edit',dialog).click()
        await title.fill('Revisi '+tag)
        await write('PUT',/\/study-plan\/\d+$/,()=>button('Simpan Jadwal').click())
        await p.reload({waitUntil:'networkidle'})
        const row=p.getByText('Revisi '+tag,{exact:true}).first()
        await row.click()
        await write('PUT',/\/complete$/,()=>button('Selesai',dialog).click())
        await p.reload({waitUntil:'networkidle'})
        await row.click()
        await button('Hapus',dialog).click()
        await write('DELETE',/\/study-plan\/\d+$/,()=>button('Hapus Jadwal').click())
        await p.reload({waitUntil:'networkidle'})
        assert.equal(await row.count(),0)
      })
      await check('generate',async()=>{
        await visit('study-plan')
        await button('Buat Rencana Otomatis').click()
        const preview=await write('POST',/\/generate$/,()=>button('Lihat Pratinjau').click())
        assert(preview.plans.length>0)
        await write('POST',/\/generate\/save$/,()=>button('Simpan Rencana').click())
        await p.reload({waitUntil:'networkidle'})
        await p.getByText(preview.plans[0].title,{exact:true}).first().waitFor()
      })
    }
    assert.deepEqual(errors,[])
  }finally{await p.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{for(const role of ['admin','tutor','siswa'])await run(browser,role)}
  finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
