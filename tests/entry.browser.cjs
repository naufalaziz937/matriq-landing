const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const width of [320, 390, 768, 1366]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 320 ? 480 : 820 },
        reducedMotion: "reduce",
      });
      await page.route("**/*", (r) =>
        new URL(r.request().url()).hostname === "localhost"
          ? r.continue()
          : r.abort(),
      );
      for (const route of ["login", "register"]) {
        await page.goto((process.env.BASE_URL || "http://localhost:3000") + "/" + route);
        const form = page.locator("form").first();
        await form.waitFor();
        const submit = form.locator("button[type=submit]");
        await submit.scrollIntoViewIfNeeded();
        assert(
          await submit.evaluate(
            (el) => el.getBoundingClientRect().bottom <= innerHeight + 1,
          ),
        );
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        assert(
          await form.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        );
        await form.locator("input[type=email]").focus();
        await page.keyboard.press("Tab");
        assert(
          await page.evaluate(() => document.activeElement !== document.body),
        );
        await page.locator("h1").first().scrollIntoViewIfNeeded();
        await page.screenshot({
          path: ".artifacts/entry/" + route + "-" + width + ".png",
        });
        console.log("PASS", route, width);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
