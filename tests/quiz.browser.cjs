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
      let t = Date.now();
      await p.goto(base + "/quiz");
      await p.locator(".shelf article").first().waitFor();
      console.log(
        "catalog",
        width,
        Date.now() - t,
        await p.locator(".shelf article").count(),
      );
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.getByLabel("Cari paket").fill("Tarik kesimpulan");
      await hit("Cari");
      await p
        .locator(".shelf article")
        .filter({ hasText: "Tarik kesimpulan" })
        .getByText("Main", { exact: true })
        .click();
      await hit("Tanpa Batas");
      await hit("Mulai kuis");
      let previous = "";
      for (let round = 0; round < 5; round++) {
        const card = p.locator(".deck article");
        await card.waitFor();
        const q = await card.locator("h2").first().innerText();
        assert.notEqual(q, previous);
        previous = q;
        assert.equal(await p.locator(".game progress").count(), 0);
        await card.locator("button").first().click();
        await p.locator(".verdict").waitFor();
        await card.waitFor();
      }
      await hit("Keluar");
      await p
        .locator(".shelf article")
        .filter({ hasText: "Tarik kesimpulan" })
        .getByText("Main", { exact: true })
        .click();
      console.log("PASS endless cycles and exit", width);
      await hit("Mulai kuis");
      for (let i = 0; i < 2; i++) {
        const art = p.locator(".deck article");
        await art.waitFor();
        if (i === 0 && width === 360) {
          const help = p.locator(".floating-support>button");
          assert(!(await help.isVisible()));
          await hit("Jeda / keluar");
          await p.getByText("Keluar dari kuis?").waitFor();
          await hit("Lanjutkan");
          await art.waitFor();
        }
        if ((await art.locator("button").count()) === 2) {
          const rect = await art.boundingBox();
          const x = rect.x + rect.width / 2,
            y = rect.y + 50;
          await p.mouse.move(x, y);
          await p.mouse.down();
          await p.mouse.move(x + 12, y);
          await p.mouse.up();
          assert(await art.isVisible());
          const right = await art.locator("button").last().innerText();
          const delta = right.includes("Benar") ? 120 : -120;
          if (width === 360) {
            const cdp = await p.context().newCDPSession(p);
            const touch = (type, offset) =>
              cdp.send("Input.dispatchTouchEvent", {
                type,
                touchPoints: type === "touchEnd" ? [] : [{ x: x + offset, y }],
              });
            await touch("touchStart", 0);
            for (let j = 1; j <= 6; j++)
              await touch("touchMove", (delta * j) / 6);
            await touch("touchEnd", 0);
          } else {
            await p.mouse.move(x, y);
            await p.mouse.down();
            await p.mouse.move(x + delta, y, { steps: 6 });
            await p.mouse.up();
          }
        } else {
          let labels = await art.locator("button").allInnerTexts();
          await p.keyboard.press(
            String(labels.findIndex((l) => l.includes("Paus termasuk")) + 1),
          );
        }
        if (!i) {
          await p.locator(".verdict").waitFor();
          await art.waitFor();
          await p.reload();
          await art.waitFor();
        }
      }
      await p.locator(".finish").waitFor();
      await p.getByRole("button", { name: "Ulangi", exact: true }).waitFor();
      assert.match(await p.locator(".finish").innerText(), /100% akurat/);
      await hit("Semua paket");
      await p.locator(".shelf article").first().waitFor();
      await hit("Analitik");
      await p.locator(".bars span").first().waitFor();
      console.log("PASS swipe, keyboard, reload, score and analytics", width);
      if (process.env.MATRIQ_QUIZ_BANK) {
        await hit("Paket");
        for (const [title, selector] of [
          ["Membaca tabel dan membandingkan data", "table"],
          ["Membaca grafik batang", "figure"],
        ]) {
          await p.getByLabel("Cari paket").fill(title);
          await hit("Cari");
          await p
            .locator(".shelf article")
            .filter({ hasText: title })
            .getByText("Main", { exact: true })
            .click();
          await p.getByLabel("Jumlah kartu").fill("1");
          await hit("Mulai kuis");
          await p.locator(".deck " + selector).waitFor();
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await p.screenshot({
            path: "../Audit-Matriq/" + selector + "-" + width + ".png",
            fullPage: true,
          });
          await p.locator(".deck input").fill("0");
          await hit("Periksa jawaban");
          await p.locator(".finish " + selector).waitFor();
          await p
            .getByRole("button", { name: "Ulangi", exact: true })
            .waitFor();
          await hit("Semua paket");
          await p.locator(".shelf article").first().waitFor();
        }
        console.log("PASS tables and bar charts", width);
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
