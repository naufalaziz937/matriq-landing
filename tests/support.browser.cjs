const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = "http://localhost:3000";
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    let reads = 0;
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.pathname.endsWith("/settings/public")) reads++;
      return [base, "http://localhost:8001"].includes(u.origin)
        ? r.continue()
        : r.abort();
    });
    await p.goto(base + "/login", { waitUntil: "networkidle" });
    await p.locator("[type=email]").fill("admin@example.test");
    await p.locator("[type=password]").fill(process.env.MATRIQ_TEST_PASSWORD);
    await p.locator("button[type=submit]").click();
    await p.waitForURL("**/dashboard");
    await p.goto(base + "/settings", { waitUntil: "networkidle" });
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    await btn("CS / Bantuan").click();
    const editor = p.locator(".editor");
    const removeFaq = editor.locator("section").last().locator("button.remove");
    while (await removeFaq.count()) await removeFaq.first().click();
    const cards = editor.locator("section").first().locator("article");
    await cards.first().waitFor();
    for (let i = await cards.count(); i > 0; i--)
      await cards.last().locator(".remove:is(button)").click();
    const targets = {
      WhatsApp: "081234567890",
      Instagram: "matriq_test",
      FAQ: "",
      Email: "support@example.test",
      Telegram: "https://t.me/test",
      Discord: "https://discord.gg/test",
      TikTok: "https://www.tiktok.com/@test",
      Website: "https://example.test/site",
      "Custom Link": "https://example.test/link",
    };
    for (const [kind, target] of Object.entries(targets)) {
      await btn("Tambah kanal").click();
      const c = cards.last();
      await c.locator("select").first().selectOption({ label: kind });
      if (target) await c.locator('input[maxlength="2048"]').fill(target);
      if (["Email", "WhatsApp"].includes(kind))
        await c.locator('input[maxlength="500"]').fill("Halo & tes");
      if (kind === "Website") await c.getByLabel("Halaman").fill("/dashboard");
    }
    await btn("Tambah FAQ").click();
    await editor.getByLabel("Pertanyaan", { exact: true }).fill("Cara masuk?");
    await editor.getByLabel("Jawaban", { exact: true }).fill("Gunakan email.");
    await editor.getByLabel("Terbitkan").check();
    await cards
      .nth(1)
      .locator("header")
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await p.waitForTimeout(400);
    const start = await cards.nth(1).locator("[draggable]").boundingBox();
    await p.mouse.move(start.x + 9, start.y + 9);
    await p.mouse.down();
    await p.mouse.move(start.x + 14, start.y - 50, { steps: 12 });
    await p.mouse.move(start.x + 14, start.y - 63, { steps: 6 });
    await p.mouse.up();
    if (
      (await cards.first().locator("select").first().inputValue()) !==
      "Instagram"
    )
      throw Error("drag");
    await btn("Naikkan Kanal bantuan 2").click();
    assert.equal(await p.locator(".sample a").count(), 9);
    await p.setViewportSize({ width: 360, height: 740 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await p.setViewportSize({ width: 1366, height: 850 });
    const save = p.waitForResponse(
      (r) =>
        r.request().method() === "PUT" && r.url().endsWith("/admin/settings"),
    );
    await p.locator("form footer button[type=submit]").click();
    const res = await save;
    assert.equal(res.status(), 200);
    await p.getByText("Pengaturan berhasil disimpan.").first().waitFor();
    const dial = p.locator(".support-dial:not(.sample)");
    const main = dial.locator(".main");
    await main.waitFor();
    await main.click();
    assert.equal(await dial.locator("a").count(), 8);
    await p.keyboard.press("Escape");
    await p.goto(base + "/dashboard", { waitUntil: "networkidle" });
    const n = reads;
    for (const w of [1366, 390, 320]) {
      await p.setViewportSize({ width: w, height: w === 320 ? 560 : 820 });
      await p.emulateMedia({
        reducedMotion: w === 320 ? "reduce" : "no-preference",
      });
      await p.waitForTimeout(320);
      await main.focus();
      await p.keyboard.press("Enter");
      await p.keyboard.press("Tab");
      const a = dial.locator("a");
      await a.first().waitFor();
      assert(await a.first().evaluate((el) => el === document.activeElement));
      assert.deepEqual(await a.allTextContents(), Object.keys(targets));
      assert.deepEqual(
        await a.evaluateAll((els) => els.map((e) => e.getAttribute("href"))),
        [
          "https://wa.me/6281234567890?text=Halo%20%26%20tes",
          "https://www.instagram.com/matriq_test/",
          "#faq",
          "mailto:support@example.test?subject=Halo%20%26%20tes",
          ...Object.values(targets).slice(4),
        ],
      );
      await p.waitForTimeout(680);
      assert(
        await dial.locator(".channels").evaluate((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.top >= 0 &&
            r.right <= innerWidth &&
            el.scrollWidth <= el.clientWidth + 1
          );
        }),
      );
      if (w === 320)
        assert.equal(
          await a.first().evaluate((el) => getComputedStyle(el).animationName),
          "none",
        );
      if (process.env.SUPPORT_SHOTS)
        await p.screenshot({
          path: process.env.SUPPORT_SHOTS + "/support-" + w + ".png",
        });
      await p.keyboard.press("Escape");
      assert.equal(await a.count(), 0);
      await main.click();
      await p.mouse.click(5, 5);
      assert.equal(await a.count(), 0);
      await main.click();
      await main.click();
      assert.equal(await a.count(), 0);
      await main.click();
      await a.nth(2).click();
      assert.equal(await a.count(), 0);
      await p.locator("dialog[open] summary").click();
      await p.getByText("Gunakan email.").first().waitFor();
      await p.getByLabel("Cari FAQ").fill("xxxx");
      await p
        .getByText(/Tidak ada hasil/)
        .first()
        .waitFor();
      await p.keyboard.press("Escape");
      if (await p.locator("dialog[open]").count())
        await p.keyboard.press("Escape");
      await p.locator("dialog[open]").waitFor({ state: "hidden" });
      console.log("PASS", w);
    }
    assert.equal(reads, n);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
