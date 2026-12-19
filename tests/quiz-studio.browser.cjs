// Only for the loopback session-private fixture.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = "http://localhost:3000",
  title = "Kilat " + Date.now();
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const [name, width] of [
      ["tutor", 1366],
      ["admin", 1366],
      ["siswa", 390],
      ["siswa", 1366],
    ]) {
      const p = await b.newPage({
        viewport: { width, height: 844 },
        hasTouch: width < 500,
        acceptDownloads: true,
      });
      p.setDefaultTimeout(22000);
      p.on("pageerror", (e) => console.log("runtime", e.message.slice(0, 100)));
      p.on("response", (r) => {
        if (r.url().endsWith("/quiz") && r.status() >= 400)
          console.log("quiz error", r.status());
      });
      await p.route("**/*", (r) =>
        [base, "http://localhost:8001"].includes(
          new URL(r.request().url()).origin,
        )
          ? r.continue()
          : r.abort(),
      );
      const button = (n) =>
        p.getByRole("button", { name: n, exact: true }).first();
      const click = (n) => button(n).click();
      await p.goto(base + "/login", {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      await p.locator("[type=email]").fill(name + "@example.test");
      await p.locator("[type=password]").fill(process.env.MATRIQ_TEST_PASSWORD);
      await p.locator("button[type=submit]").click();
      await p.waitForURL("**/dashboard");
      const shot = async (view) => {
        if (!process.env.QUIZ_SHOTS) return;
        await p.waitForTimeout(320);
        await p.screenshot({
          path:
            process.env.QUIZ_SHOTS +
            "/" +
            name +
            "-" +
            width +
            "-" +
            view +
            ".png",
          fullPage: true,
        });
      };
      const start = Date.now();
      await p.goto(base + "/quiz");
      await p.locator(".filters").first().waitFor();
      await p.locator("[role=status]").first().waitFor({ state: "hidden" });
      console.log(name, width, "catalog ms", Date.now() - start);
      await shot("catalog");
      if (name !== "siswa") {
        await p.setViewportSize({ width: 360, height: 800 });
        await click("Ekspor Quiz");
        assert.equal(await p.locator(".quiz-export select option").count(), 5);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await shot("export");
        await p.keyboard.press("Escape");
        await p.setViewportSize({ width, height: 844 });
      }
      if (name === "tutor") {
        await click("Ekspor Quiz");
        const [d] = await Promise.all([
          p.waitForEvent("download"),
          click("Unduh XLSX"),
        ]);
        assert.equal(d.suggestedFilename(), "matriq_template_quiz.xlsx");
        await click("Buat Quiz");
        const subject = p.locator(".studio .filters select").nth(0);
        await subject.selectOption({ label: "PBM" });
        assert.equal(
          await p.locator(".workbench option[value=calc]").count(),
          0,
        );
        await subject.selectOption({ label: "PK" });
        assert.equal(
          await p.locator(".workbench option[value=calc]").count(),
          1,
        );
        await p.getByText("Impor dari Excel", { exact: true }).click();
        await p.locator('input[accept=".xlsx"]').setInputFiles({
          name: "template.xlsx",
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          buffer: require("fs").readFileSync(await d.path()),
        });
        await p
          .getByText(/Belum ada soal\. Isi setidaknya/)
          .first()
          .waitFor();
        const [issue] = await Promise.all([
          p.waitForEvent("download"),
          click("Unduh laporan kesalahan"),
        ]);
        assert.match(
          require("fs").readFileSync(await issue.path(), "utf8"),
          /Belum ada soal/,
        );
        const filled = require("child_process").execFileSync(
          "python",
          ["../backend-rust/tests/quiz-workbook.py", title],
          { input: require("fs").readFileSync(await d.path()) },
        );
        await p.locator('input[accept=".xlsx"]').setInputFiles({
          name: "fixture.xlsx",
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          buffer: filled,
        });
        await p.getByText("PBM · 7 soal", { exact: true }).waitFor();
        await p.getByText("PK · 1 soal", { exact: true }).waitFor();
        await click("Simpan 2 draf");
        await p.getByText(/2 draf tersimpan/).waitFor();
        await click("← Katalog");
        await p
          .locator(".shelf article")
          .filter({ hasText: title })
          .filter({ hasText: /7 kartu/ })
          .getByText("Buka studio")
          .click();
        await shot("editor");
        await click("Pratinjau kartu");
        await shot("preview");
        await click("Tutup");
        await click("Simpan draf");
        await click("Kirim moderasi");
        await p
          .locator(".shelf article")
          .filter({ hasText: title })
          .getByText("pending")
          .waitFor();
      } else if (name === "admin") {
        await p
          .locator(".shelf article")
          .filter({ hasText: title })
          .filter({ hasText: /7 kartu/ })
          .getByText("Buka studio")
          .click();
        await button("Terbitkan").waitFor();
        await shot("moderation");
        await click("Terbitkan");
        await p
          .locator(".shelf article")
          .filter({ hasText: title })
          .getByText("published")
          .waitFor();
      } else {
        await p
          .locator(".shelf article")
          .filter({ hasText: title })
          .getByText("Main", { exact: true })
          .click();
        await shot("mode");
        await click("Mulai kuis");
        const art = p.locator(".deck article");
        for (let i = 0; i < 7; i++) {
          await art.waitFor();
          await shot("game" + i);
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (i < 3)
            await art
              .locator("button")
              .nth(i === 2 ? 1 : 0)
              .click();
          if (i === 3) {
            await art
              .getByRole("button", { name: "Turun", exact: true })
              .click();
            await art
              .getByRole("button", { name: "Kecil", exact: true })
              .click();
            await click("Periksa pasangan");
          }
          if (i === 4) {
            if (
              (await art.locator(".row span").first().innerText()).endsWith("2")
            )
              await art
                .locator(".row")
                .last()
                .locator("button")
                .first()
                .click();
            await click("Periksa urutan");
          }
          if (i === 5) {
            await art.locator("input").fill("tiga");
            await click("Periksa jawaban");
          }
          if (i === 6) {
            await click("Balik kartu ↻");
            await click("Sudah paham");
          }
          if (i === 0) {
            await p.locator(".verdict").waitFor();
            await shot("feedback");
          }
          if (i !== 6)
            await p
              .getByText(new RegExp("Kartu " + (i + 2) + " "))
              .first()
              .waitFor();
        }
        await p.locator(".finish").waitFor();
        assert(!(await p.locator(".finish").innerText()).includes("|"));
        if (process.env.MATRIQ_QUIZ_BANK) {
          await p
            .locator(".answer-line")
            .filter({ hasText: "= Turun" })
            .first()
            .waitFor();
        }
        await shot("review");
        assert.match(await p.locator(".finish").innerText(), /60 poin/);
        assert.match(await p.locator(".finish").innerText(), /100% akurat/);
        await click("Semua paket");
        await click("Analitik");
        await p.locator(".bars span").first().waitFor();
        await shot("history");
      }
      console.log("PASS", name, width);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
