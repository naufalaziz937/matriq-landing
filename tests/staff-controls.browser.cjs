const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:3210';
const widths = process.env.STAFF_TEST_WIDTH ? [Number(process.env.STAFF_TEST_WIDTH)] : [320, 375, 425, 768, 1024, 1280, 1440, 1920];
const output = path.join(__dirname, '..', '.artifacts', 'staff-controls');

async function makePage(browser, role) {
  const context = await browser.newContext({ viewport: { width: 320, height: 620 }, reducedMotion: 'reduce' });
  const user = { user_id: role, nama: 'Akun Uji', email: 'fixture@example.test', role, is_activate: true };
  const reportType = { id: 'users', label: 'Pengguna', total: 1, description: 'Akun siswa', filters: ['role', 'search', 'campus_id'] };
  const row = { nama: 'Akun Uji', role };
  const plan = { success: true };
  const records = {
    '/auth/me': user,
    '/admin/users': [user],
    '/admin/reports/types': [reportType],
    '/admin/reports/users/preview': { rows: [row], columns: ['nama','role'], total: 1, available: true },
    '/admin/reports/recent': [],
    '/kampus': Array.from({ length: 12 }, (_, i) => ({ id: i + 1, nama: 'Kampus ' + (i + 1) })),
    '/admin/settings': { system: { default_export_format: 'csv' } },
    '/tutor/questions': [],
    '/tutor/questions/summary': { total: 0, active: 0, review: 0, rejected: 0 },
    '/tutor/dashboard': { summary: { total_questions: 0 }, recent_content: [], recent_moderation: [] },
    '/admin/analytics/user-growth': [{ day: '2026-11-30', total: 1 }],
    '/admin/analytics/role-distribution': [{ role: 1, total: 1 }],
    '/admin/analytics/overview': { total_tryout_recaps: 0, total_practice_sessions: 0 },
    '/admin/analytics/recent-activity': [],
    '/user/practice/analytics': { summary: { sessions: 0 }, trend: [], subtests: [], history: [] },
  };
  await context.addInitScript(user => {
    localStorage.setItem('token', 'fixture');
    localStorage.setItem('user', JSON.stringify(user));
  }, user);
  const requests = [];
  let rejectExport = true;
  await context.route(url => url.pathname.startsWith('/api/'), async route => {
    const url = new URL(route.request().url());
    const key = url.pathname.slice(4);
    requests.push(key + url.search);
    if (key === '/admin/reports/users/export/csv') {
      if (rejectExport) { rejectExport = false; return route.fulfill({ status: 500, json: { message: 'Ekspor uji gagal.' } }); }
      return route.fulfill({ headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="matriq-test.csv"', 'access-control-expose-headers': 'Content-Disposition' }, body: '\ufeffnama,role\r\nAkun Uji,1' });
    }
    return route.fulfill({ json: { ...plan, data: records[key] ?? [], pagination: { total: 1, page: 1, total_pages: 1 } } });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(page.url() + ' ' + error.message));
  return { page, errors, requests };
}

async function visit(page, url, heading) {
  await page.goto(base + url, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: heading, exact: true }).waitFor();
}

async function assertNoOverflow(page, context) {
  const sizes = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(sizes[0] <= sizes[1] + 1, context + ' ' + sizes.join('/'));
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const admin = await makePage(browser, 1);
    const tutor = await makePage(browser, 3);
    const student = await makePage(browser, 2);
    for (const width of widths) {
      for (const [session, url, title] of [
        [admin, '/reports', 'Laporan dan Ekspor'],
        [admin, '/dashboard', 'Halo, Akun'],
        [tutor, '/tutor/questions', 'Bank Soal Tutor'],
        [tutor, '/dashboard', 'Halo, Akun'],
        [student, '/practice', 'Practice Analytics'],
      ]) {
        const { page } = session;
        await page.setViewportSize({ width, height: 800 });
        await visit(page, url, title);
        await assertNoOverflow(page, url);
        if ([320, 768, 1440].includes(width)) await page.screenshot({ path: path.join(output, width + '-' + url.replaceAll('/', '-') + '-' + (session === admin ? 'admin' : session === tutor ? 'tutor' : 'siswa') + '.png') });
      }
      console.log(width + 'px Admin, Tutor, Siswa');
    }
    const page = admin.page;
    await page.setViewportSize({ width: 320, height: 560 });
    await visit(page, '/reports', 'Laporan dan Ekspor');
    await page.getByRole('combobox', {name:'Role',exact:true}).click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.ok(await page.getByRole('combobox',{name:'Role',exact:true}).getByText('Admin').isVisible());
    await page.getByRole('combobox', {name:'ID kampus',exact:true}).click();
    await page.getByRole('combobox',{name:'Cari pilihan'}).fill('tidak ada');
    await page.getByText('Pilihan tidak ditemukan.').waitFor();
    await page.getByRole('combobox',{name:'Cari pilihan'}).fill('Kampus 12');
    await page.getByRole('option',{name:'Kampus 12',exact:true}).click();
    assert.ok(await page.getByRole('combobox',{name:'ID kampus',exact:true}).getByText('Kampus 12').isVisible());

    const open = page.getByRole('button', { name: 'Ekspor data' });
    await open.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await open.click();
    const exportDialog = page.getByRole('dialog', {name:'Ekspor Pengguna'});
    await exportDialog.waitFor();
    assert.equal(await page.evaluate(() => document.body.style.position), 'fixed');
    const locked = await page.evaluate(() => -parseFloat(document.body.style.top));
    assert.equal(await page.evaluate(() => document.querySelector('#__nuxt').inert), true);
    await exportDialog.getByRole('button', { name: 'Unduh laporan' }).click();
    await exportDialog.getByRole('alert').getByText('Ekspor uji gagal.').waitFor();
    const downloaded = page.waitForEvent('download');
    await exportDialog.getByRole('button', { name: 'Unduh laporan' }).click();
    assert.equal((await downloaded).suggestedFilename(), 'matriq-test.csv');
    await exportDialog.waitFor({ state:'hidden' });
    assert.equal(await page.evaluate(() => document.body.style.position), '');
    const restored = await page.evaluate(() => scrollY);
    assert.ok(Math.abs(restored - locked) <= 2, JSON.stringify({ before, locked, restored }));
    assert.ok(admin.requests.some(url => url.includes('/export/csv?role=1')));

    await page.goto(base + '/users');
    await page.getByRole('button', {name:'Tambah User'}).click();
    const userForm = page.getByRole('dialog', {name:'Tambah user'});
    await userForm.getByRole('combobox', {name:'Role',exact:true}).click();
    await userForm.getByRole('option', {name:'Tutor',exact:true}).click();
    assert.ok(await userForm.getByRole('combobox', {name:'Role',exact:true}).getByText('Tutor').isVisible());
    assert.ok(await userForm.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert.ok(await userForm.locator('footer').isVisible());
    await page.evaluate(() => { void document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$appDialog.alert({ title: 'Dialog kedua', message: 'Uji modal bertumpuk' }); });
    const inner = page.getByRole('alertdialog', { name:'Dialog kedua' });
    await inner.waitFor();
    assert.ok(await page.locator('form[aria-label="Tambah user"]').evaluate(element => Boolean(element.closest('[inert]'))));
    await inner.getByRole('button',{ name:'Mengerti' }).click();
    await inner.waitFor({ state:'hidden' });
    assert.equal(await page.evaluate(() => document.body.style.position), 'fixed');
    assert.ok(await userForm.getByRole('combobox',{ name:'Role',exact:true }).evaluate(element => element === document.activeElement));
    await page.keyboard.press('Escape');
    await userForm.waitFor({state:'hidden'});
    await page.getByRole('button', {name:'Tambah User'}).click();
    await page.keyboard.press('Escape');
    await userForm.waitFor({state:'hidden'});

    await visit(tutor.page, '/tutor/questions', 'Bank Soal Tutor');
    await tutor.page.getByRole('button', { name:'Buat Soal' }).click();
    const question = tutor.page.getByRole('dialog', {name:'Form soal Tutor'});
    await question.getByRole('combobox', { name:'Subtes',exact:true }).click();
    await tutor.page.keyboard.press('Escape');
    assert.ok(await question.isVisible());
    await tutor.page.keyboard.press('Escape');
    await question.waitFor({state:'hidden'});

    for (const session of [admin,tutor,student]) assert.deepEqual(session.errors, []);
    console.log('Dropdown, search, focus/modal scroll, role filter, export failure and recovery passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
