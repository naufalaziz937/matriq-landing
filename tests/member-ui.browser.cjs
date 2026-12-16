const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:3447';
const widths = [320, 390, 768, 1024, 1440];
const failures = [];
const routes = {
  2: ['dashboard','roadmap','study-plan','practice','practice/session/1','materials','materials/1','tryout-recap','tryout-recap/create','tryout-recap/1','analytics','achievements','profile','about'],
  3: ['dashboard','my-questions','tutor/questions','my-questions/create','my-materials','my-materials/create','my-moderation','tutor-analytics','student-insights','profile','dashboard?action=import'],
  1: ['users','question-bank/create'],
};
async function run(browser, role) {
  const user = { user_id: 10, role, nama: 'Akun Uji', email: 'fixture@example.test', is_activate: true };
  const material = { id: 1, title: 'Materi uji', subtest: 'PU', category: 'Uji', status: 'draft', file_name:'soal.txt' };
  const question = { id:1, question_id:1, question:'Soal uji', status:'draft', options:[{key:'A',text:'Uji'}] };
  const recap = { recap_id:1, recap_at:'2026-10-05', platform:'Ruangguru', total_score:500 };
  const data = {
    '/auth/me':user, '/user/dashboard':{user,stats:{},daily_progress:{}}, '/profile':{role,user,summary:{}},
    '/profile/photo':{role,user,summary:{}},
    '/user/roadmap':{user,stages:[],readiness:{},countdown:{},target:{},tryout:{},study_summary:{},daily_recommendation:{}},
    '/user/practice':{summary:{}}, '/user/practice/session/1':{session_id:1,question_count:1,status:'in_progress',questions:[question]},
    '/user/study-plan/week-summary':{daily:[]}, '/user/study-plan/recommendations':{suggestions:[]},
    '/user/materials':{summary:{},materials:[material],pagination:{page:1,total_pages:1}}, '/user/materials/1':{material},
    '/user/tryout-recap':{summary:{}}, '/user/tryout-recap/history':{recaps:[recap],pagination:{page:1,total_pages:1}},
    '/user/tryout-recap/1':recap, '/user/analytics':{overview:{},practice:{},tryout:{}}, '/user/achievements':{summary:{}},
    '/tutor/dashboard':{summary:{},recent_content:[],recent_moderation:[]}, '/tutor/analytics':{summary:{}},
    '/tutor/student-insights':{summary:{}}, '/tutor/questions':[question], '/tutor/questions/summary':{}, '/tutor/materials':[material],
    '/admin/users':[user],
  };
  const p = await browser.newPage({ reducedMotion:'reduce', viewport:{width:1280,height:800} });
  p.setDefaultTimeout(4000);
  const writes = [];
  p.on('pageerror',e=>failures.push([p.url(),e.message,e.stack?.split('\n')[1]]));
  p.on('console',m=>{if(m.type()==='error') failures.push([p.url(),m.text().slice(0,140)]);});
  p.on('dialog',async d=>{ failures.push(['native dialog',d.message()]); await d.dismiss(); });
  await p.addInitScript(u=>{localStorage.setItem('token','fixture');localStorage.setItem('user',JSON.stringify(u));},user);
  await p.route('**/*',r=>{
    const request=r.request(), url=new URL(request.url());
    if (url.pathname.startsWith('/api/')) {
      if (!['GET','OPTIONS'].includes(request.method())) writes.push({path:url.pathname,method:request.method(),body:request.postDataBuffer()?.toString()});
      return r.fulfill({json:{success:true,data:data[url.pathname.slice(4)]??[],pagination:{page:1,total_pages:1,total:1}}});
    }
    return url.origin===base ? r.continue() : r.fulfill({contentType:'text/css',body:''});
  });
  const visit=async route=>{
    await p.goto(base+'/'+route);
    await p.locator('main, form').first().waitFor();
    await p.waitForTimeout(250);
    assert.equal(new URL(p.url()).pathname,'/'+route.split('?')[0]);
  };
  async function check(name,fn) {
    try { await fn(); console.log('PASS',role,name); }
    catch(e) { failures.push([role,name,e.message.slice(0,350)]); }
  }
  const button=(name,scope=p)=>scope.getByRole('button',{name,exact:true}).first();
  const escape=()=>p.keyboard.press('Escape');
  const modal=p.getByRole('dialog').last();
  const alert=p.getByRole('alertdialog');
  if (!process.env.MEMBER_ACTIONS_ONLY) for(const path of routes[role]) await check(path,async()=>{
    await visit(path);
    assert.ok((await p.locator('main').first().innerText()).trim().length>5,'blank');
    assert.equal(await p.locator('main.member-ui,.member-ui main').count()>0,role!==1);
    if(role!==1) assert.equal(await p.locator('main select:not(.app-select-native)').count(),0);
    for(const width of widths) {
      await p.setViewportSize({width,height:800});
      await p.waitForTimeout(75);
      const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<=1,'overflow '+width+' by '+overflow);
      if ([320,1440].includes(width)) await p.screenshot({path:'.artifacts/member-'+role+'-'+path.replace(/[^a-z0-9]/g,'-')+width+'.png'});
    }
  });
  if(role===1) {await p.close();return;}
  await check('navigation',async()=>{
    await p.setViewportSize({width:1280,height:800});
    await visit('dashboard');
    await p.locator('[data-purpose=navigation-sidebar] nav button').nth(1).click();
    await p.waitForURL('**/'+(role===2?'roadmap':'my-questions'));
    await p.setViewportSize({width:375,height:670});
    await button('Lainnya').click();
    await modal.waitFor();
    await escape();
    await modal.waitFor({state:'hidden'});
    await button('Lainnya').click();
    await modal.waitFor();
    await p.setViewportSize({width:1280,height:800});
    await p.locator('[data-sheet-backdrop]').waitFor({state:'detached'});
    await p.setViewportSize({width:375,height:670});
    await button('Buka notifikasi').click();
    await escape();
    assert.equal(await button('Buka notifikasi').getAttribute('aria-expanded'),'false');
    await button('Buka menu bantuan').click();
    await button('Tentang MatrIQ').waitFor();
    await escape();
    await button('Buka menu bantuan').waitFor();
  });
  await check('profile upload',async()=>{
    await visit('profile');
    await p.locator('input[type=file]').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
    await p.getByText(/Pilih foto JPG/).waitFor();
    await p.locator('input[type=file]').setInputFiles({name:'foto.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXr8AAAAASUVORK5CYII=','base64')});
    await p.getByText(/Foto profil diperbarui/).waitFor();
    assert.ok(writes.some(w=>w.path.endsWith('/profile/photo') && w.body.includes('foto.png')));
    await button('Edit Profil').click();
    await modal.getByRole('combobox').first().click();
    await escape();
    assert.ok(await modal.isVisible());
    await escape();
  });
  if(role===2) {
    await check('study date, time and validation',async()=>{
      await visit('study-plan');
      await button('Tambah Jadwal').click();
      await button('Simpan Jadwal').click();
      await modal.getByText('Kolom ini wajib diisi.').first().waitFor();
      await modal.locator('input[required]').first().fill('Belajar uji');
      await modal.getByRole('button',{name:/Tanggal jadwal/}).click();
      await p.getByRole('dialog',{name:'Tanggal jadwal'}).getByRole('button',{name:/^12 /}).click();
      await button('Pilih').click();
      await p.getByRole('button',{name:/Waktu mulai/}).click();
      await p.getByRole('combobox',{name:'Jam',exact:true}).click();
      await p.getByRole('option',{name:'14',exact:true}).click();
      await button('Pilih').click();
      await button('Simpan Jadwal').click();
      await p.waitForTimeout(300);
      assert.match(writes.find(w=>w.path.endsWith('/study-plan'))?.body||'',/-12T07:00/);
      await button('Buat Rencana Otomatis').click();
      await modal.getByRole('checkbox').first().click();
      await escape();
    });
    await check('cancel practice',async()=>{
      await visit('practice/session/1');
      await button('Selesaikan Sekarang').click();
      await alert.waitFor();
      await escape();
      assert.ok(!writes.some(w=>w.path.endsWith('/complete')));
    });
    await check('onboarding',async()=>{
      user.is_activate=false;
      await visit('dashboard');
      await modal.waitFor();
      assert.equal(await modal.locator('select.app-select-native').count(),5);
      await modal.locator('input[type=file]').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
      await modal.getByText(/Pilih foto JPG/).waitFor();
      await escape();
    });
    await check('login help',async()=>{
      await p.evaluate(()=>localStorage.clear());
      await p.goto(base+'/login');
      await p.getByRole('button',{name:/Lupa/i}).click();
      await alert.waitFor();
      await escape();
      await p.goto(base+'/register');
      await p.locator('form').waitFor();
    });
  } else {
    await check('question form keyboard and radio',async()=>{
      await visit('my-questions');
      await button('Buat Soal').click();
      const select=modal.getByRole('combobox').first();
      await select.focus(); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter');
      assert.equal(await select.getAttribute('aria-expanded'),'false');
      await modal.getByRole('radio').nth(1).check();
      await escape();
      await modal.waitFor({state:'hidden'});
    });
    await check('material confirmation',async()=>{
      await visit('my-materials');
      await button('Hapus').click(); await alert.waitFor();
      await button('Batal',alert).click();
      assert.ok(!writes.some(w=>w.method==='DELETE'));
      await button('Hapus').click(); await button('Hapus materi',alert).click();
      await p.waitForTimeout(200);
      assert.ok(writes.some(w=>w.method==='DELETE'));
    });
    await check('material file drop and multipart',async()=>{
      await visit('my-materials/create');
      await p.getByLabel('Judul').fill('Materi uji');
      await p.getByLabel('Kategori').fill('Latihan');
      await button('Pilih atau seret berkas').evaluate(el=>{
        const dt=new DataTransfer();dt.items.add(new File(['isi materi'],'materi.txt',{type:'text/plain'}));
        el.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
      });
      await p.getByText(/materi.txt/).waitFor();
      await button('Simpan Materi').click();
      await p.waitForTimeout(350);
      assert.ok(writes.some(w=>w.path.endsWith('/tutor/materials') && w.body.includes('materi.txt') && w.body.includes('isi materi')));
    });
  }
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try { await Promise.all([1,2,3].map(role=>run(browser,role))); }
  finally { await browser.close(); }
  console.log(JSON.stringify(failures));
  if (failures.length) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
