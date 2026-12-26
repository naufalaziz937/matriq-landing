// Use only the session-private API from backend-rust/tests/isolated.rs.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const base='http://localhost:3000',api='http://localhost:8001/api'
const password=process.env.MATRIQ_TEST_PASSWORD
assert(password)
const tag=crypto.randomUUID().slice(0,8)
async function run(browser,role,stage) {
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
    if(stage && name!=='moderate' || !stage && role==='admin' && name==='moderate')return
    if(process.argv.length>2&&!process.argv.slice(2).includes(name))return
    try{await fn();console.log('PASS',role,name)}
    catch(e){if(stage)throw e;console.error('FAIL',role,name,e.message.slice(0,260),await p.locator('main button:visible,[role=dialog] button:visible').allTextContents().then(v=>v.slice(-9).map(s=>s.trim().slice(0,25))));process.exitCode=1}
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
      const [file]=await Promise.all([p.waitForEvent('download'),button('Template dengan Contoh Soal').click()])
      await dialog.locator('input[type=file]').setInputFiles({name:'soal.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:require('node:child_process').execFileSync('python',['../backend-rust/tests/bank.py','one',role+tag],{input:fs.readFileSync(await file.path())})})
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
    const choose=async i=>{
      await dialog.locator('select.app-select-native').nth(i).locator('option:not([disabled])').first().waitFor({state:'attached'})
      await dialog.getByRole('combobox').nth(i+(await dialog.locator('input[list]').count())).click()
      await p.getByRole('option',{disabled:false}).first().click()
    }
    if(role==='admin')await check('campus',async()=>{
      await visit('campuses')
      const name='Universitas QA '+tag, prodi='Prodi QA '+tag
      await button('Tambah Kampus').click()
      await dialog.getByLabel('Nama Kampus').fill(name)
      await dialog.getByLabel('Singkatan').fill('U'+tag)
      await dialog.getByLabel('Jenis').fill('PTN')
      await choose(0)
      await choose(1)
      await write('POST',/\/campuses$/,()=>button('Simpan Kampus').click())
      await button('Tambah Prodi').click()
      await dialog.getByLabel('Kode SNBT').fill(tag.toUpperCase())
      await dialog.getByLabel('Nama Program Studi').fill(prodi)
      await write('POST',/\/prodi$/,()=>button('Simpan Prodi').click())
      await button('Edit '+prodi).click()
      await dialog.getByLabel('Nama Program Studi').fill(prodi+' edit')
      await write('PUT',/\/prodi\/\w+$/,()=>button('Simpan Prodi').click())
      await button('Edit '+prodi+' edit').waitFor()
      await p.getByPlaceholder(/Cari kampus/).fill(name)
      await button('Edit '+name).click()
      await dialog.getByLabel('Nama Kampus').fill(name+' edit')
      await write('PUT',/\/campuses\/\d+$/,()=>button('Simpan Kampus').click())
      await button('Edit '+name+' edit').waitFor()
      await write('PUT',/\/campuses\/\d+$/,()=>button('Nonaktifkan '+name+' edit').click())
      await button('Aktifkan '+name+' edit').waitFor()
    })
    if(role!=='siswa')await check('moderate',async()=>{
      const question='Pertanyaan uji '+tag
      const card=p.locator('article').filter({hasText:question})
      if(role==='tutor'){
        await visit('my-questions')
        await button('Buat Soal').click()
        await choose(0)
        await choose(1)
        await dialog.locator('textarea').first().fill(question)
        for(const key of 'ABCDE')await dialog.getByPlaceholder('Pilihan '+key).fill('Jawaban '+key)
        await dialog.locator('textarea').last().fill('Pembahasan soal latihan.')
        const row=await write('POST',/\/tutor\/questions$/,()=>button('Kirim untuk Review').click())
        assert.equal(row.status,'review')
        await run(browser,'admin','reject')
        await visit('my-questions')
        await button('Buka notifikasi').click()
        await write('PUT',/\/notifications\/\d+\/read$/,()=>p.getByRole('button').filter({hasText:question}).first().click())
        await visit('my-questions')
        await button('Edit',card).click()
        await dialog.locator('textarea').first().fill(question+' revisi')
        await write('PUT',/\/tutor\/questions\/\d+$/,()=>button('Simpan Soal').click())
        await dialog.waitFor({state:'hidden'})
        await card.getByText(question+' revisi',{exact:true}).waitFor()
        const submitted=await write('PUT',/\/submit$/,()=>button('Kirim Ulang',card).click())
        assert.equal(submitted.status,'review')
        await run(browser,'admin','approve')
        await visit('my-questions')
        await card.getByText('Aktif',{exact:true}).waitFor()
        await button('Buka notifikasi').click()
        await write('PUT',/\/notifications\/read-all$/,()=>button('Tandai semua dibaca').click())
        await button('Tandai semua dibaca').waitFor({state:'hidden'})
      }else{
        await visit('moderation')
        if(stage==='reject'){
          await button('Tolak',card).click()
          await dialog.locator('textarea').fill('Perbaiki pertanyaan ini.')
          const rejected=await write('PUT',/\/reject$/,()=>button('Tolak Soal',dialog).click())
          assert.equal(rejected.status,'rejected')
        }else{
          const approved=await write('PUT',/\/approve$/,()=>button('Setujui',card).click())
          assert.equal(approved.status,'active')
        }
        await card.waitFor({state:'detached'})
        await p.reload({waitUntil:'networkidle'})
        assert.equal(await card.count(),0)
      }
    })
    if(role==='admin'){
      await check('category',async()=>{
        await visit('question-bank')
        await button('Kategori/Topik').click()
        const label='Kategori '+tag
        const input=p.getByLabel('Nama kategori')
        await input.fill(label)
        await write('POST',/\/content-categories$/,()=>button('Tambah',dialog).click())
        const row=p.locator('div').filter({has:p.locator('strong').filter({hasText:label})}).last()
        await button('Edit',row).click()
        await input.fill(label+' edit')
        await write('PUT',/\/content-categories\/\d+$/,()=>button('Simpan',dialog).click())
        await row.getByText(label+' edit',{exact:true}).waitFor()
        await button('Arsipkan',row).click()
        await write('POST',/\/archive$/,()=>button('Arsipkan',p.getByRole('alertdialog')).click())
        await button('Arsipkan',row).waitFor({state:'detached'})
        await button('Hapus',row).click()
        await write('DELETE',/\/content-categories\/\d+$/,()=>button('Hapus Kategori').click())
        await row.waitFor({state:'detached'})
      })
      await check('bank',async()=>{
        await visit('question-bank/create')
        const question='Admin QA '+tag
        for(let i=0;i<2;i++){
          await p.locator('main select.app-select-native').nth(i).locator('option:not([disabled])').first().waitFor({state:'attached'})
          await p.locator('main').getByRole('combobox').nth(i).click()
          await p.getByRole('option',{disabled:false}).first().click()
        }
        await p.getByPlaceholder('Tulis pertanyaan...').fill(question)
        for(const key of 'ABCDE')await p.getByPlaceholder('Pilihan '+key).fill('Jawaban '+key)
        await p.locator('main textarea').last().fill('Pembahasan soal latihan.')
        const q=await write('POST',/\/admin\/questions$/,()=>button('Simpan Soal').click())
        await p.waitForURL('**/question-bank')
        const menu=button('Aksi soal '+q.id)
        await menu.click()
        await button('Edit').click()
        await p.getByPlaceholder('Tulis pertanyaan...').fill(question+' edit')
        await write('PUT',/\/admin\/questions\/\d+$/,()=>button('Simpan Soal').click())
        await p.waitForURL('**/question-bank/'+q.id)
        await visit('question-bank')
        await p.getByText(question+' edit',{exact:true}).first().waitFor()
        await menu.click()
        await button('Hapus').click()
        await write('DELETE',/\/admin\/questions\/\d+$/,()=>button('Hapus Soal',dialog).click())
        await p.reload({waitUntil:'networkidle'})
        assert.equal(await menu.count(),0)
      })
    }
    if(role==='tutor')await check('performance',async()=>{
      for(const [path,endpoint] of [['tutor-analytics','analytics'],['student-insights','student-insights']]){
        await visit(path)
        const root=p.locator('main')
        await root.getByRole('combobox').click()
        const [r]=await Promise.all([
          p.waitForResponse(r=>r.url()===api+'/tutor/'+endpoint+'?period=7d'&&r.request().method()==='GET'),
          p.getByRole('option',{name:'7 hari terakhir'}).click()
        ])
        assert.equal(r.status(),200)
        const stats=(await r.json()).data
        if(stats.available){
          await root.getByText(stats.average_accuracy.toLocaleString('id-ID')+'%',{exact:true}).first().waitFor()
          await root.getByText('Akurasi harian',{exact:true}).waitFor()
          assert.equal(stats.correct_count+stats.wrong_count,stats.total_attempts)
        }else await root.getByText(stats.notice,{exact:true}).waitFor()
        for(const width of [320,390,768,1280,1920]){
          await p.setViewportSize({width,height:850})
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+width)
          assert(!/NaN|undefined/.test(await root.innerText()))
        }
      }
    })
    assert.deepEqual(errors,[])
  }finally{await p.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{for(const role of ['tutor','admin','siswa'])await run(browser,role)}
  finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
