const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const assert = require("node:assert/strict");
const base = "http://localhost:3000";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    async function login(role, width) {
      const p = await b.newPage({ viewport: { width, height: 800 } });
      p.setDefaultTimeout(16000);
      await p.route("**/*", (r) =>
        ["http://localhost:8001", base].includes(
          new URL(r.request().url()).origin,
        )
          ? r.continue()
          : r.abort(),
      );
      p.on("pageerror", (e) => console.error(e.message.slice(0, 140)));
      await p.goto(base + "/login", { waitUntil: "networkidle" });
      await p.locator("[type=email]").fill(role + "@example.test");
      await p.locator("[type=password]").fill(process.env.MATRIQ_TEST_PASSWORD);
      await p.locator("button[type=submit]").click();
      await p.waitForURL("**/dashboard");
      return p;
    }

    const go = async (p, path) => {
      const started = performance.now();
      await p.goto(base + path, { waitUntil: "networkidle" });
      console.log(
        path,
        Math.round(performance.now() - started),
        "ms to network idle",
      );
    };
    const check = async (p) => {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        p.url(),
      );
      console.log("PASS", p.url());
    };
    const a = await login("admin", 1366);
    await go(a, "/settings");
    await a.getByText("Belajar adaptif", { exact: true }).first().click();
    await a
      .getByText(/PU · 1 soal|Kuota belum cukup/)
      .first()
      .waitFor();
    if (!(await a.locator("#preview-live").isChecked())) {
      await a.locator("#preview-live").evaluate((e) => e.click());
      await a.getByText("Simpan perubahan", { exact: true }).first().click();
      await a.getByText("Pengaturan berhasil disimpan.").first().waitFor();
    }
    await check(a);
    const p = await login("siswa", 390);
    try {
      await p.locator('.focus-panel a[href*="diagnostic"]').first().waitFor();
      assert.equal(
        await p.locator('.focus-panel a[href*="full=1"]').count(),
        0,
      );
      await check(p);
      await p.locator('.focus-panel a[href*="diagnostic"]').first().click();
      for (let i = 0; i < 7; i++) {
        await p.waitForFunction(
          (n) => document.querySelector(".session progress")?.value === n,
          i,
        );
        if (i === 1) await p.reload({ waitUntil: "networkidle" });
        await p.locator(".session .option").nth(1).click();
      }
      await p.waitForURL("**/practice/learn?id=*");
      await p.getByText("Pembahasan", { exact: true }).first().waitFor();
      await check(p);
      await go(p, "/practice/notebook");
      await p.locator(".book summary").first().click();
      await p.locator(".book textarea").first().fill("Cek langkah kedua");
      await p.getByText("Simpan catatan").first().click();
      await p.getByText("Tersimpan", { exact: true }).first().waitFor();
      await check(p);
      await p.getByText("Ulangi soal", { exact: true }).first().click();
      await p.locator(".session .option").first().click();
      await p.getByText("Pembahasan", { exact: true }).first().waitFor();
      await go(p, "/roadmap");
      await p.locator(".focus-panel article").first().waitFor();
      await check(p);
      await go(p, "/study-plan");
      await p
        .getByText(/Jadwalkan ·/)
        .first()
        .click();
      await p.getByText("Simpan Jadwal", { exact: true }).first().waitFor();
      await check(p);
      for (const path of ["/quiz", "/practice"]) {
        await go(p, path);
        await p.locator(".book-link").waitFor();
        await check(p);
      }
      await go(p, "/practice/configure/PK");
      await p
        .locator('[aria-labelledby="practice-configuration"] select')
        .first()
        .selectOption("adaptive");
      await p
        .locator(
          '[aria-labelledby="practice-configuration"] button.learning-action',
        )
        .first()
        .click();
      await p.locator(".session .option").first().click();
      await p.getByText("Pembahasan", { exact: true }).first().waitFor();
      await check(p);
      const t = await login("tutor", 1280);
      await go(t, "/tutor-analytics");
      await t.getByText("Analisis kesalahan per soal").first().waitFor();
      await check(t);
      await go(a, "/analytics");
      await a.getByText("Analisis kesalahan per soal").first().waitFor();
      await check(a);
    } catch (e) {
      console.error(p.url(), (await p.locator("body").innerText()).slice(-480));
      throw e;
    }
  } finally {
    await b.close();
  }
})();
