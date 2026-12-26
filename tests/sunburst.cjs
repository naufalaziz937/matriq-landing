const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const {login,visit,button,errors}=require('./community.cjs')
const assert=require('node:assert/strict')
const manifest=require('../utils/cursor-manifest.json')
async function run(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await login(b,'siswa',1366)
 p.setDefaultTimeout(22000)
 await visit(p,'/account','main h1')
 await p.getByText('Pratinjau 30 kursor').click()
 const preview=p.locator('details [data-tool-cursor]:has(img)')
 assert.equal(await preview.count(),30)
 for(const theme of ['Terang','Gelap']){
 await button(p,'Buka menu profil').click()
 await button(p,theme).click()
 await p.keyboard.press('Escape')
 await p.waitForTimeout(450)
 await preview.nth(15).scrollIntoViewIfNeeded()
 for(const [name,item] of Object.entries(manifest)){
 const loc=p.locator('details [data-tool-cursor="'+name+'"]:has(img)')
 const [css,w]=await loc.evaluate(async el=>{const img=el.querySelector('img');await img.decode();return [getComputedStyle(el).cursor,img.naturalWidth]})
 assert.equal(w,32)
 assert(css.includes(item.file)&&css.includes(item.hotspot.join(' ')),name+' '+css.slice(-100))
 }
 await p.screenshot({path:'.artifacts/community-test/cursors-'+theme+'.png'})
 console.log('PASS 30 decoded SVGs and hotspots',theme)
 }
 // Clicking away from a focused control should complete the pop.
 await p.locator('details summary').filter({hasText:'Pratinjau 30'}).focus()
 const pointer=p.locator('[data-tool-cursor=pointer]')
 await pointer.hover()
 await pointer.evaluate(el=>{
   el.dataset.frames='0'
   const watcher=new MutationObserver(()=>{if(el.dataset.sunFrame==='pointer')el.dataset.frames=String(Number(el.dataset.frames)+1)})
   watcher.observe(el,{attributes:true,attributeFilter:['style']})
   setTimeout(()=>watcher.disconnect(),2000)
 })
 await p.mouse.down()
 await p.mouse.up()
 await p.waitForFunction(()=>Number(document.querySelector('[data-tool-cursor=pointer]').dataset.frames)>=4,null,{timeout:3000})
 console.log('PASS click animation through focus change')
 const wait=p.locator('[data-tool-cursor=wait]')
 await wait.hover()
 await p.waitForSelector('[data-sun-frame=wait]')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.waitForSelector('[data-sun-frame]',{state:'detached'})
 for(const n of [24,40]){
 await button(p,n+' px').click()
 await p.waitForFunction(()=>getComputedStyle(document.documentElement).getPropertyValue('--sun-pen').includes('data:image'))
 await p.waitForFunction(n=>decodeURIComponent(getComputedStyle(document.documentElement).getPropertyValue('--sun-text')).includes('width="'+n+'"'),n)
 for(const [name,item] of Object.entries(manifest)){
 const css=await p.locator('details [data-tool-cursor="'+name+'"]:has(img)').evaluate(el=>getComputedStyle(el).cursor)
 assert(css.includes(item.hotspot.map(x=>Math.round(x*n/32)).join(' ')),name+' '+n)
 }
 }
 await button(p,'32 px').click()
 const sample=p.locator('.trial .sample')
 await sample.scrollIntoViewIfNeeded()
 const start=await sample.boundingBox()
 await p.mouse.move(start.x+40,start.y+40)
 await p.mouse.down()
 await p.mouse.move(start.x+70,start.y+50,{steps:5})
 await p.mouse.up()
 await p.waitForTimeout(350)
 const moved=await sample.boundingBox()
 assert(moved.x>start.x+20)
 const corner=sample.locator('[data-tool-cursor=nwse-resize]')
 await corner.hover()
 await p.mouse.down()
 const handle=await corner.boundingBox()
 await p.mouse.move(handle.x+40,handle.y+20,{steps:4})
 await p.mouse.up()
 await p.waitForTimeout(350)
 const changed=await sample.boundingBox()
 assert(changed.width>moved.width+10,JSON.stringify({moved,handle,changed}))
 await visit(p,'/friends?tab=search')
 const search=p.getByLabel('Cari teman',{exact:true})
 await search.fill('Latihan')
 await search.press('Control+a')
 assert.equal(await search.evaluate(el=>el.selectionEnd-el.selectionStart),7)
 console.log('PASS drag, resize and text selection')
 console.log('PASS scaling and reduced motion')
 const id=await p.evaluate(async()=>{
      const call=async(path,body)=>{
        const response=await fetch('http://localhost:8001/api/user/practice/'+path,{
          method:body?'POST':'GET',headers:{Authorization:'Bearer '+localStorage.getItem('token'),'Content-Type':'application/json'},body:JSON.stringify(body)})
        if(!response.ok)throw Error('practice '+response.status)
        return (await response.json()).data
      }
      const cat=(await call('subtests/PK/categories')).find(c=>c.available_questions)
      return (await call('session',{subtest:'PK',difficulty_levels:[1],category_ids:[cat.id],question_count:1,duration_minutes:15})).session_id
    })
    await visit(p,'/practice/session/'+id,'.ut-answer')
 await button(p,'Coretan').click()
 const canvas=p.locator('.scratch canvas')
 for(const [label,id] of Object.entries({Pena:'pen',Pensil:'pencil',Stabilo:'highlighter',Penghapus:'eraser'})){
 await button(p,label).click()
 assert((await canvas.evaluate(el=>getComputedStyle(el).cursor)).includes(id+'.svg'))
 await canvas.scrollIntoViewIfNeeded()
 const box=await canvas.boundingBox()
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2)
 const ink=await canvas.evaluate(el=>[...el.getContext('2d').getImageData(475,355,10,10).data].some(x=>x))
 assert.equal(ink,id!=='eraser')
 }
 console.log('PASS four drawing tools at canvas midpoint')
 const touch=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:750}})
 await touch.goto('http://localhost:34128/login')
 await touch.waitForSelector('html[data-cursor=system]')
 assert(!(await touch.locator('body').evaluate(el=>getComputedStyle(el).cursor)).includes('svg'))
 assert.deepEqual(errors,[])
 console.log('PASS touch fallback')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
