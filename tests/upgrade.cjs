const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const password=require('node:fs').readFileSync('../backend-rust/.local/test-password','utf8').trim()
const base='http://localhost:34128'
const errors=[]
const button=(p,name)=>p.getByRole('button',{name,exact:true}).first()
const shots='.artifacts/community-test/'
async function visit(p,path,selector='main h1'){
  await p.goto(base+path,{waitUntil:'domcontentloaded'})
  await p.locator(selector).first().waitFor()
  await p.waitForTimeout(360)
  const w=p.viewportSize().width
  await p.screenshot({path:shots+'night-'+path.split('/')[1]+'-'+w+'.png'})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow')
  assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
  const low=await p.evaluate(()=>{
    const rgb=c=>c.match(/[\d.]+/g)?.map(Number)
    const lum=c=>c.slice(0,3).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0)
    const result=new Set()
    for(const el of document.querySelectorAll('body *')){
      if(!el.getClientRects().length||!Array.from(el.childNodes).some(n=>n.nodeType===3 && n.textContent.trim()))continue
      let bg, parent=el
      while(parent){
        const css=getComputedStyle(parent)
        if(css.backgroundImage!=='none')break
        const c=rgb(css.backgroundColor)
        if(c?.length===3||c?.[3]>.85){bg=c;break}
        parent=parent.parentElement
      }
      if(!bg)continue
      const fg=rgb(getComputedStyle(el).color)
      if(!fg)continue
      const contrast=(lum(fg)+.05)/(lum(bg)+.05)
      if(Math.max(contrast,1/contrast)<4.45)result.add(el.tagName+'.'+String(el.className).slice(0,38)+' '+fg+' on '+bg)
    }
    return [...result].slice(0,9)
  })
  console.log('CHECK',path,w,low.join(' | '))
  assert.deepEqual(low,[],path+' text contrast')
}
async function login(b,name,width){
  const p=await b.newPage({viewport:{width,height:850},colorScheme:'dark',reducedMotion:'reduce'})
  p.setDefaultTimeout(13000)
  p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
  await p.context().route('**/*',route=>[base,'http://localhost:8001'].includes(new URL(route.request().url()).origin)?route.continue():route.abort())
  await visit(p,'/login')
  await p.emulateMedia({colorScheme:'light'})
  await p.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  await p.emulateMedia({colorScheme:'dark'})
  await p.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  await button(p,'Terang').click()
  assert.equal(await p.locator('html').getAttribute('data-theme'),'light')
  await button(p,'Gelap').click()
  await p.emulateMedia({colorScheme:'light'})
  await p.locator('[type=email]').fill(name+'@example.test')
  await p.locator('[type=password]').fill(password)
  await p.locator('button[type=submit]').click()
  await p.waitForURL('**/dashboard')
  await p.locator('main').waitFor()
  await p.waitForFunction(()=>!!navigator.serviceWorker?.controller)
  return p
}
async function offline(p){
  const icons=await p.evaluate(async()=>{
    const manifest=await (await fetch('/manifest.webmanifest')).json()
    return Promise.all(manifest.icons.map(async icon=>{
      const img=new Image()
      img.src=icon.src
      await img.decode()
      return [icon.sizes,img.naturalWidth+'x'+img.naturalHeight]
    }))
  })
  assert.equal(icons.length,3)
  assert(icons.every(([expected,actual])=>actual===expected))
  const urls=await p.evaluate(async()=>{
    const images=await fetch('/mascot/senang.svg')
    if(!images.ok)throw Error('Illustration')
    await fetch('/manifest.webmanifest')
    await fetch('/icon-192.png?private')
    await fetch('/icon-192.png',{headers:{Authorization:'Bearer test-only'}})
    return (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(x=>new URL(x.url).pathname+new URL(x.url).search)))).flat()
  })
  assert(urls.some(x=>x.endsWith('.js')))
  assert(urls.includes('/offline.html'))
  assert(urls.every(x=>/^\/(_nuxt\/[\w.-]+\.(js|css|woff2)|mascot\/[\w.-]+|icon-\w+.png|offline.html|manifest.webmanifest)$/.test(x)))
  console.log('PASS cache allowlist',urls.length)
  await p.context().setOffline(true)
  await p.goto(base+'/dashboard',{waitUntil:'domcontentloaded'})
  await p.getByText('Koneksi terputus',{exact:true}).waitFor()
  await p.context().setOffline(false)
  await p.locator('main h1').filter({hasNotText:'Koneksi terputus'}).first().waitFor()
  console.log('PASS offline and reconnect')
}
async function run(){
  const b=await chromium.launch({channel:'chrome',headless:true})
  try{
    if(process.env.SURVEY){
      const routes={
        admin:'campuses moderation reports settings student-progress analytics tryout-recap users question-bank duplicates broadcasts tools',
        tutor:'dashboard classroom tutor-analytics my-questions my-moderation quiz',
        siswa:'account showcase history achievements practice practice/start play roadmap study-plan tools faq tryout-recap analytics'
      }
      for(const [user,paths] of Object.entries(routes)){
        const p=await login(b,user,user==='admin'?390:user==='tutor'?900:375)
        for(const path of paths.split(' ')){
          await visit(p,'/'+path,'main')
          assert.match(await p.locator('body').evaluate(el=>getComputedStyle(el).cursor),/normal.svg/,path)
          if(!p.url().includes('/'+path)) console.log('redirect',path,new URL(p.url()).pathname)
        }
        await p.close()
      }
      assert.deepEqual(errors,[])
      return
    }
    const a=await login(b,'admin',1280)
    await visit(a,'/users','table tbody tr')
    await a.locator('.skip-main').focus()
    await a.keyboard.press('Enter')
    assert(await a.locator('main').evaluate(el=>el===document.activeElement))
    const add=button(a,'Tambah User')
    await add.focus()
    await a.keyboard.press('Space')
    const modal=a.locator('[aria-modal=true]').last()
    await modal.waitFor()
    for(const k of ['Shift+Tab','Tab','Tab']){
      await a.keyboard.press(k)
      assert(await modal.evaluate(el=>el.contains(document.activeElement)))
    }
    await a.keyboard.press('Escape')
    await modal.waitFor({state:'hidden'})
    assert(await add.evaluate(el=>el===document.activeElement))
    const query=a.waitForRequest(r=>r.url().includes('admin/users')&&r.url().includes('limit=25'))
    await a.locator('.mq-pages .app-select-trigger').click()
    await a.getByRole('option',{name:'25',exact:true}).click()
    await query
    console.log('PASS skip, Space, focus trap, Escape, return focus, server limit')
    // A local paginated response tests high page numbers without seeding accounts.
    const fixture='**/api/admin/users?*'
    await a.route(fixture,async route=>{
      const query=new URL(route.request().url()).searchParams
      const page=Number(query.get('page'))
      const limit=Number(query.get('limit'))
      await route.fulfill({json:{success:true,pagination:{page,limit,total:186,total_pages:Math.ceil(186/limit)},
        data:[{user_id:10000+page,nama:'Contoh '+page,email:'qa@example.invalid',role:2}]}})
    })
    await visit(a,'/users','table tbody tr')
    await a.getByLabel('Ke halaman').fill('7')
    await a.keyboard.press('Enter')
    await a.getByText('Contoh 7',{exact:true}).waitFor()
    await button(a,'Halaman berikutnya').click()
    await a.getByText('Contoh 8',{exact:true}).waitFor()
    await button(a,'Halaman sebelumnya').click()
    await a.getByText('Contoh 7',{exact:true}).waitFor()
    await a.unroute(fixture)
    console.log('PASS direct, next and previous pagination')
    await visit(a,'/question-bank','main h1')
    await visit(a,'/dashboard')
    await offline(a)
    const s=await login(b,'siswa',375)
    await visit(s,'/dashboard','main')
    await visit(s,'/classroom')
    await visit(s,'/profile')
    await visit(s,'/friends')
    await visit(s,'/inbox')
    await visit(s,'/tryout-recap/online')
    await visit(s,'/quiz','.shelf article')
    await s.evaluate(async()=>{
      await caches.open('matriq-shell-legacy')
      await caches.open('unrelated-test')
      await navigator.serviceWorker.register('/sw.js?update-test',{scope:'/'})
    })
    await s.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
    assert.equal(await button(s,'Muat versi baru').count(),0)
    assert(await s.locator('.shelf article').count())
    console.log('PASS update deferred on quiz')
    let answers=0
    s.on('request',r=>{if(r.url().endsWith('/quiz')&&r.postData()?.includes('"answer"'))answers++})
    const card=s.locator('.shelf article').filter({hasText:'Tarik kesimpulan'}).first()
    await button(card,'Main').click()
    await button(s,'Mulai kuis').click()
    await s.locator('.deck .options').waitFor()
    assert(await s.locator('[data-focus-session] .deck').count())
    assert.equal(await s.locator('.mq-to-top:visible,[data-focus-session] [data-enter]').count(),0)
    const search=s.getByLabel('Cari soal atau topik')
    await search.focus()
    await s.keyboard.type('quiz')
    await s.keyboard.press('ArrowDown')
    assert(await s.evaluate(()=>document.activeElement.tagName==='A'))
    await s.keyboard.press('Escape')
    assert(await search.evaluate(el=>el===document.activeElement))
    await s.keyboard.type('abc')
    assert.equal(answers,0)
    await search.fill('')
    const profile=button(s,'Buka menu profil')
    await profile.click()
    await s.getByLabel('Pintasan kuis dan latihan').uncheck()
    await s.keyboard.press('Escape')
    await s.locator('main').evaluate(el=>{el.tabIndex=-1;el.focus()})
    await s.keyboard.press('a')
    assert(await s.evaluate(()=>document.activeElement.tagName==='MAIN'))
    await profile.click()
    await s.getByLabel('Pintasan kuis dan latihan').check()
    await s.keyboard.press('Escape')
    await s.locator('main').evaluate(el=>{el.tabIndex=-1;el.focus()})
    await s.keyboard.press('a')
    assert(await s.locator('.deck .options button').first().evaluate(el=>el===document.activeElement),
      JSON.stringify(await s.evaluate(()=>[document.activeElement.tagName,document.activeElement.className,
        [...document.querySelectorAll('[aria-modal=true],[role=listbox],dialog:modal,.app-select-open')].map(e=>[e.className,e.getClientRects().length])])))
    await s.keyboard.press('ArrowRight')
    assert.equal(answers,0)
    await s.screenshot({path:shots+'night-card.png'})
    await s.keyboard.press('Enter')
    await s.waitForTimeout(1200)
    assert.equal(answers,1)
    console.log('PASS quiz shortcut confirmation')
    const id=await s.evaluate(async()=>{
      const call=async(path,body)=>{
        const response=await fetch('http://localhost:8001/api/user/practice/'+path,{
          method:body?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},body:JSON.stringify(body)})
        if(!response.ok)throw Error('practice '+response.status)
        return (await response.json()).data
      }
      const cat=(await call('subtests/PK/categories')).find(c=>c.available_questions)
      return (await call('session',{subtest:'PK',difficulty_levels:[1],category_ids:[cat.id],question_count:1,duration_minutes:15})).session_id
    })
    await visit(s,'/practice/session/'+id,'.ut-answer')
    await s.keyboard.press('a')
    await s.getByText('Jawaban tersimpan',{exact:true}).waitFor()
    await s.keyboard.press('Enter')
    assert.equal(await s.locator('[aria-modal=true]').count(),0)
    assert(await s.locator('.ut-answer input').first().isChecked())
    console.log('PASS practice saves without final submission')
    await s.goto(base+'/dashboard',{waitUntil:'domcontentloaded'})
    await s.locator('main').waitFor()
    assert.equal(await button(s,'Muat versi baru').count(),0)
    await s.goto(base+'/showcase')
    const bio=s.getByLabel('Bio',{exact:true})
    await bio.fill('Belum disimpan')
    await s.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js?next-session',{scope:'/'})})
    await s.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
    assert.equal(await bio.inputValue(),'Belum disimpan')
    assert.equal(await s.getByText(/Versi baru tersedia/).count(),0)
    await s.goto('about:blank')
    await s.waitForTimeout(900)
    await s.goto(base+'/dashboard')
    await s.locator('main').waitFor()
    await s.waitForFunction(async()=>!(await caches.keys()).includes('matriq-shell-legacy'))
    assert(await s.evaluate(async()=>(await caches.keys()).includes('unrelated-test')))
    console.log('PASS automatic session update, unsaved bio and scoped cache cleanup')
    assert.deepEqual(errors,[])
  } finally { await b.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
