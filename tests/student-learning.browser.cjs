const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const user = { user_id: 999, role: 2, nama: 'Siswa Uji', email: 'siswa@example.test', is_activate: true };
const subtests = [
  ['PU', 'Penalaran Umum'], ['PPU', 'Pengetahuan dan Pemahaman Umum'], ['PBM', 'Pemahaman Bacaan dan Menulis'],
  ['PK', 'Pengetahuan Kuantitatif'], ['LBI', 'Literasi Bahasa Indonesia'], ['LBE', 'Literasi Bahasa Inggris'], ['PM', 'Penalaran Matematika'],
].map(([code, name]) => ({ code, name, available_questions: 12, answered: 0, accuracy: null }));
subtests[3] = { ...subtests[3], answered: 10, accuracy: 60 };
const today = new Date().toISOString().slice(0, 10);
const completed_at = new Date().toISOString();
const result = { session_id: 1, subtest: 'PK', status: 'completed', category_names: ['Aljabar'], accuracy: 60, question_count: 10, correct_count: 6, wrong_count: 4, unanswered_count: 0, duration_seconds: 840, completed_at, server_time: completed_at };
const roadmap = {
  snbt_year: 2027, readiness: { percentage: 20 }, current_stage: 2, milestones: [{ type: 'practice', title: 'Latih kategori Aljabar', path: '#stages' }],
  daily_recommendation: { title: 'Fokus pada Pengetahuan Kuantitatif', description: 'Tinjau jawabanmu lalu coba kategori lain.', subtest_code: 'PK' },
  stages: ['Fondasi', 'Penguasaan kategori soal', 'Latihan intensif', 'Rekap tryout', 'Final review'].map((title, i) => ({ id: i + 1, title, detail: 'Progres tahap', description: 'Lihat langkah belajar yang tersedia.', progress: i === 0 ? 100 : i === 1 ? 40 : 0, status: ['completed', 'active', 'available', 'locked', 'locked'][i] })),
};
const plan = { plan_id: 1, title: 'Latihan Aljabar', type: 'practice', subtest: 'PK', status: 'pending', start_at: today + 'T19:00:00+07:00', duration_minutes: 25, target_questions: 10 };
const fixture = {
  '/auth/me': user,
  '/user/dashboard': { user, daily_progress: { target_questions: 20, completed_questions: 10 } },
  '/user/practice': { subtests, levels: [{ level: 1, name: 'Fundamental' }] },
  '/user/practice/analytics': { summary: { sessions: 1, answered: 10, correct: 6, wrong: 4, accuracy: 60, average_score: 60, duration_seconds: 840, streak_days: 1 }, subtests, history: [result], trend: [{ day: today, accuracy: 60, average_score: 60, answered: 10 }] },
  '/user/practice/subtests/PK/categories': [{ id: 1, name: 'Aljabar', available_questions: 12 }],
  '/user/practice/availability': { available_questions: 12 },
  '/user/practice/session': { session_id: 2 },
  '/user/practice/session/1': result,
  '/user/practice/session/1/result': { ...result, review: [{ question_id: 1, question: 'Berapakah 2 + 2?', selected_answer: 'A', correct_answer: 'B', explanation: 'Dua ditambah dua adalah empat.', options: [{ key: 'A', text: '3' }, { key: 'B', text: '4' }], is_correct: false }] },
  '/user/practice/session/2': { ...result, session_id: 2, status: 'in_progress', deadline_at: new Date(Date.now() + 3600000).toISOString(), questions: [{ question_id: 2, question: 'Berapakah 2 + 2?', options: [{ key: 'A', text: '4' }], answered: false }] },
  '/user/practice/session/2/answer': { saved: true },
  '/user/practice/session/2/complete': { ...result, session_id: 2, review: [] },
  '/user/roadmap': roadmap,
  '/user/study-plan': [plan], '/user/study-plan/day': [plan],
  '/user/study-plan/week-summary': { planned: 1, completed: 0, daily: [{ date: today, planned: 1, completed: 0, plans: [plan] }] },
  '/user/study-plan/recommendations': { streak_days: 1, suggestions: [], milestones: [] },
  '/user/tryout-recap': { summary: { total_recap: 0 } },
  '/user/tryout-recap/history': { recaps: [], pagination: { total: 0, page: 1, total_pages: 1 } },
  '/user/tryout-recap/1': { recap_id: 1, recap_at: completed_at, platform: 'Platform Uji', total_score: 500 },
  '/profile/me': { user, role: 2, summary: {} },
  '/user/achievements': { summary: { total: 0 }, achievements: [], latest: [], almost_unlocked: [] },
};
const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:3210';
const output = path.join(__dirname, '..', '.artifacts', 'student-learning');
const routes = [
  ['/practice', 'Practice Analytics'], ['/practice/start', 'Pilih subtes latihan'],
  ['/practice/session/1?view=review', 'Review Soal'], ['/roadmap', 'Roadmap Belajar'], ['/study-plan', 'Agenda Hari Ini'],
  ['/analytics', 'Analytics Belajar'], ['/tryout-recap', 'Rekap Tryout'], ['/achievements', 'Pencapaian'], ['/profile', 'Profil & Pengaturan Akun'],
  ['/dashboard', '10 / 20 Soal'], ['/tryout-recap/create', 'Tambah Rekap Tryout'], ['/tryout-recap/1', 'Edit Rekap Tryout'],
];

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.addInitScript(value => {
      localStorage.setItem('token', 'student-layout-test');
      localStorage.setItem('user', JSON.stringify(value));
    }, user);
    await context.route(url => url.pathname.startsWith('/api/'), route => {
      const url = new URL(route.request().url());
      const data = fixture[url.pathname.slice(4)] ?? [];
      return route.fulfill({ json: { success: true, data } });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(page.url() + ' ' + error.message));
    page.on('console', msg => { if (/Failed to resolve component|hydration mismatch/i.test(msg.text())) errors.push(msg.text()); });
    fs.mkdirSync(output, { recursive: true });
    const widths = process.env.STUDENT_TEST_WIDTH ? [Number(process.env.STUDENT_TEST_WIDTH)] : [320, 375, 425, 768, 1024, 1280, 1440, 1920];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [route, title] of routes) {
        await page.goto(baseUrl + route, { waitUntil: 'domcontentloaded' });
        await page.getByRole('heading', { name: title, exact: true }).waitFor();
        const geometry = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, main: document.querySelector('main').scrollWidth, client: document.querySelector('main').clientWidth }));
        assert.ok(geometry.scroll <= width + 1 && geometry.main <= geometry.client + 1, JSON.stringify({ route, width, geometry }));
        assert.doesNotMatch(await page.locator('main').innerText(), /\b(NaN|Infinity|undefined)\b/);
        if ([320, 768, 1440].includes(width)) await page.screenshot({ path: path.join(output, width + '-' + route.replace(/[^a-z0-9]+/gi, '-') + '.png') });
      }
      console.log(width + 'px: ' + routes.length + ' routes passed');
    }
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(baseUrl + '/practice');
    await page.getByRole('combobox', { name: 'Periode' }).click();
    await page.getByRole('option', { name: '7 hari' }).click();
    await page.getByRole('button', { name: 'Skor (%)' }).click();
    await page.getByRole('link', { name: 'Mulai Latihan', exact: true }).click();
    await page.getByRole('button', { name: /PK · Pengetahuan Kuantitatif/ }).click();
    await page.getByLabel('Fundamental').check();
    await page.getByLabel(/Aljabar/).check();
    await page.getByRole('button', { name: 'Tinjau Ringkasan' }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('heading', { name: 'Siap mulai latihan?' }).waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Tinjau Ringkasan' }).click();
    await dialog.getByRole('button', { name: 'Mulai Latihan' }).click();
    await page.waitForURL('**/practice/session/2');
    await page.getByRole('button', { name: 'A 4', exact: true }).click();
    await page.getByText(/1 dijawab/).waitFor();
    await page.getByRole('button', { name: 'Kumpulkan', exact: true }).click();
    await dialog.getByRole('button', { name: 'Kumpulkan', exact: true }).click();
    await dialog.getByRole('button', { name: 'Lihat hasil' }).click();
    await page.getByRole('heading', { name: 'Latihan Selesai', exact: true }).waitFor();
    await page.goto(baseUrl + '/practice/session/1?view=review');
    await page.getByRole('link', { name: '1', exact: true }).waitFor();
    let releaseHistory;
    const waitForHistory = new Promise(resolve => { releaseHistory = resolve; });
    await page.route('**/api/user/tryout-recap/history?*', async route => {
      const params = new URL(route.request().url()).searchParams;
      for (const key of ['platform','date_from','date_to']) assert.equal(params.has(key), false);
      await waitForHistory;
      await route.fulfill({ json:{success:true,data:fixture['/user/tryout-recap/history']} });
    });
    await page.goto(baseUrl + '/tryout-recap');
    const history = page.locator('section[aria-busy="true"]').filter({ hasText:'Riwayat Rekap' });
    const dots = history.locator('.matriq-loader__dot');
    try {
      await dots.first().waitFor();
      assert.equal(await dots.count(),3);
      assert.equal(await dots.first().evaluate(el => getComputedStyle(el).animationName),'none');
      assert.equal(await page.getByText('Belum ada riwayat rekap.', { exact:false }).isVisible(),false);
    } finally { releaseHistory(); }
    await page.getByText('Belum ada riwayat rekap.', { exact:false }).waitFor();

    let dashboardAttempts = 0;
    await page.route('**/api/user/dashboard', async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      if (++dashboardAttempts === 1) return route.fulfill({status:500,json:{success:false,message:'Dashboard tidak tersedia.'}});
      return route.fulfill({json:{success:true,data:fixture['/user/dashboard']}});
    });
    await page.goto(baseUrl + '/dashboard');
    const retry = page.getByRole('alert').filter({hasText:'Dashboard tidak tersedia.'}).getByRole('button',{name:'Coba Lagi'});
    await retry.waitFor();
    const beforeRetry = dashboardAttempts;
    await retry.click();
    await page.getByText('10 / 20 Soal', {exact:false}).first().waitFor();
    assert.equal(dashboardAttempts,beforeRetry+1);
    assert.deepEqual(errors, []);
    console.log('Practice flow, history loader and empty state, dashboard retry, and console passed');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
