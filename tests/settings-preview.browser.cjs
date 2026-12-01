const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const output = path.join(__dirname, '..', '.artifacts', 'settings-preview');
  fs.mkdirSync(output, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 720 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(10000);
    const user = { user_id: 1, role: 1, nama: 'Admin Uji', is_activate: true };
    const writes = [], errors = [];
    const configured = { general: { app_name:'MatrIQ', app_tagline:'Belajar UTBK' }, users:{registration_enabled:true},system:{maintenance_mode:false} };
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(user => {
      localStorage.setItem('token', 'settings-fixture');
      localStorage.setItem('user', JSON.stringify(user));
    }, user);
    await page.route(url => url.pathname.startsWith('/api/'), async route => {
      const request = route.request();
      if (request.method() === 'PUT') {
        const changes = request.postDataJSON();
        writes.push(changes);
        for (const [category,values] of Object.entries(changes)) Object.assign(configured[category],values);
      }
      const data = {
        '/api/auth/me': user,
        '/api/admin/settings': configured,
        '/api/admin/settings/system-status': { api:'online', database:'connected' },
      }[new URL(request.url()).pathname] || [];
      await route.fulfill({ json:{ success:true, data } });
    });
    const base = process.env.BASE_URL || 'http://127.0.0.1:3216';
    await page.goto(base + '/settings');
    await page.getByRole('heading', {name:'Application Control Center'}).waitFor();
    const category = name => page.getByRole('navigation', {name:'Kategori Control Center'}).getByRole('button', {name,exact:true});
    const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    for (const width of [320,375,425,768,1024,1280,1440,1920]) {
      await page.setViewportSize({width,height:820});
      for (const name of ['Umum & Branding','Customer Service','UTBK & Akademik','Maintenance','Pengumuman','Fitur & Akun']) {
        await category(name).click();
        await noOverflow();
      }
      console.log(width + 'px: 6 kategori tanpa overflow halaman');
    }
    await page.setViewportSize({width:320,height:720});
    await page.getByLabel('Cari pengaturan').fill('cut off no match');
    await page.getByText('Tidak ada pengaturan yang cocok.').waitFor();
    await page.getByLabel('Cari pengaturan').fill('');
    await category('Customer Service').click();
    await page.getByRole('button',{name:'Tutup',exact:true}).click();
    await page.getByRole('main').getByRole('button',{name:'Bantuan',exact:true}).click();
    const help = page.getByRole('dialog',{name:'Bantuan MatrIQ'});
    await help.getByText('Di luar jam operasional', {exact:false}).waitFor();
    assert.ok(await page.evaluate(() => document.body.style.position === 'fixed'));
    await page.screenshot({path:path.join(output,'customer-service-320.png')});
    await page.keyboard.press('Escape');
    await help.waitFor({state:'hidden'});
    console.log('Modal bantuan tertutup dengan Escape.');
    await category('UTBK & Akademik').click();
    await page.getByLabel('Ujian dimulai').fill('2030-01-10');
    await page.getByRole('button',{name:'Sesudah',exact:true}).click();
    await page.getByText('Periode UTBK telah berakhir.',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Batalkan perubahan'}).click();
    assert.equal(await page.getByLabel('Ujian dimulai').inputValue(), '');
    console.log('Countdown dan reset lulus.');
    assert.deepEqual(writes, []);
    await category('Maintenance').click();
    const maintenance = page.getByRole('switch',{name:/Aktifkan maintenance/});
    await maintenance.press('Space');
    assert.ok(await maintenance.isChecked());
    await page.getByRole('button',{name:'Simpan perubahan',exact:true}).click();
    await page.getByRole('button',{name:'Simpan perubahan akses',exact:true}).click();
    await page.getByText('Pengaturan berhasil disimpan.',{exact:true}).waitFor();
    await category('Pengumuman').click();
    await page.getByRole('combobox',{name:'Tipe'}).click();
    await page.getByRole('option',{name:'Peringatan',exact:true}).click();
    await page.getByRole('button',{name:'Tutup pengumuman'}).click();
    await page.getByRole('button',{name:'Tampilkan kembali'}).waitFor();
    await page.setViewportSize({width:1440,height:1000});
    await page.evaluate(() => window.scrollTo(0,0));
    await page.screenshot({path:path.join(output,'control-center-1440.png')});
    await page.getByRole('button',{name:'Pengaturan aktif',exact:true}).click();
    await page.getByRole('heading',{name:'Settings',exact:true}).waitFor();
    assert.deepEqual(errors, []);
    assert.deepEqual(writes, [{system:{maintenance_mode:true}}]);
    console.log('Search, reset, support dialog, countdown, confirmation, announcement, legacy tab, and scoped write passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
