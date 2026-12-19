// Run against tests/isolated.rs with MATRIQ_BROWSER_FIXTURES=1 only.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [360, 1366]) {
      const p = await b.newPage({
        viewport: { width, height: 800 },
        hasTouch: width === 360,
      });
      p.setDefaultTimeout(45000);
      const base = "http://localhost:3000";
      await p.route("**/*", (r) =>
        [base, "http://localhost:8001"].includes(
          new URL(r.request().url()).origin,
        )
          ? r.continue()
          : r.abort(),
      );
      p.on("pageerror", (e) => console.log("runtime", e.message.slice(0, 100)));
      const hit = (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
      await p.goto(base + "/login", { waitUntil: "networkidle" });
      await p.locator("[type=email]").fill("siswa@example.test");
      await p.locator("[type=password]").fill(process.env.MATRIQ_TEST_PASSWORD);
      await p.locator("button[type=submit]").click();
      await p.waitForURL("**/dashboard");
      const times = [];
      for (let i = 0; i < 6; i++) {
        const start = Date.now();
        await p.goto(base + "/quiz");
        await p.locator(".shelf article").first().waitFor();
        if (i) times.push(Date.now() - start);
      }
      console.log(width, times, times.sort((a, b) => a - b)[2]);
      if (process.env.MATRIQ_QUIZ_BANK) {
        await p
          .locator(".shelf article")
          .filter({ hasText: "50 kartu" })
          .first()
          .getByText("Main", { exact: true })
          .click();
        const choices = p.locator(".lengths button");
        await choices.first().waitFor();
        assert.equal(await choices.count(), 5);
        for (const [i, n] of [5, 10, 15, 20, 50].entries()) {
          await choices.nth(i).click();
          assert.equal(
            await p.getByLabel("Jumlah kartu").inputValue(),
            String(n),
          );
        }
        assert(
          await p.evaluate(
            () =>
              getComputedStyle(document.documentElement).overflow === "hidden",
          ),
        );
        await p.keyboard.press("Escape");
        await p.locator("dialog.veil").waitFor({ state: "hidden" });
        const target = p
          .locator(".shelf article")
          .filter({ hasText: "Penghubung kalimat" });
        while (!(await target.count())) {
          const loaded = p.waitForResponse(
            (r) =>
              r.url().endsWith("/api/quiz") &&
              r.request().postDataJSON()?.op === "catalog",
          );
          await hit("Berikutnya");
          await loaded;
          await p.locator(".kilat [role=status]").waitFor({ state: "hidden" });
        }
      } else {
        await p.getByLabel("Cari paket").fill("Penghubung kalimat");
        await hit("Cari");
      }
      await p
        .locator(".shelf article")
        .filter({ hasText: "Penghubung kalimat" })
        .getByText("Main", { exact: true })
        .click();
      await hit("Mulai kuis");
      const card = p.locator(".deck article");
      await card.waitFor();
      await p.route(
        "**/api/quiz",
        async (r) => {
          if (r.request().postDataJSON().op === "answer") {
            const reply = await r.fetch();
            assert(reply.ok());
            return r.abort("internetdisconnected");
          }
          return r.fallback();
        },
        { times: 1 },
      );
      if (await card.locator("input").count()) {
        await card.locator("input").fill("karena");
        await hit("Periksa jawaban");
      } else {
        await card.getByText(/agar/).click();
      }
      await hit("Coba lagi");
      await p.locator(".verdict").waitFor();
      await card.waitFor();
      assert.match(await p.locator(".game").innerText(), /10 poin/);
      await p.reload();
      await card.waitFor();
      assert.match(await p.locator(".game").innerText(), /10 poin/);
      if (await card.locator("input").count()) {
        await card.locator("input").fill("karena");
        await hit("Periksa jawaban");
      } else {
        await card.getByText(/agar/).click();
      }
      await p.locator(".finish").waitFor();
      await p.getByRole("button", { name: "Ulangi", exact: true }).waitFor();
      assert.match(await p.locator(".finish").innerText(), /20 poin/);
      console.log("PASS dropped response, retry, reload, exact score", width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
