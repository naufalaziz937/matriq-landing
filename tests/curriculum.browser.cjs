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

    for (const [role, width] of [
      ["admin", 1366],
      ["tutor", 390],
    ]) {
      const p = await login(role, width);
      try {
        if (role === "tutor") {
          await p.goto(base + "/question-bank", { waitUntil: "networkidle" });
          await p.waitForURL("**/dashboard");
          console.log("PASS tutor redirected from admin question bank");
        }
        await p.goto(
          base + (role === "admin" ? "/question-bank" : "/my-questions"),
          { waitUntil: "networkidle" },
        );
        await p
          .getByRole("button", { name: /Import Excel/ })
          .first()
          .click();
        const dl = p.waitForEvent("download");
        await p.getByText("Unduh Template", { exact: true }).click();
        const file = await (await dl).path();
        const bytes = require("node:child_process").execFileSync("python", [
          "-c",
          `
import sys,openpyxl,io
b=openpyxl.load_workbook(io.BytesIO(open(sys.argv[1],'rb').read()))
assert b.sheetnames==['Soal','Referensi','LIP']
cat=next(r[1] for r in list(b['Referensi'].values)[15:] if r[0]=='LIP')
b['LIP'].append(['LIP',cat]+[c.value for c in b['Soal'][2][2:]])
buf=io.BytesIO()
b.save(buf)
sys.stdout.buffer.write(buf.getvalue())`,
          file,
        ]);
        await p
          .locator('input[accept=".xlsx"]')
          .first()
          .setInputFiles({
            name: "valid.xlsx",
            mimeType:
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            buffer: bytes,
          });
        await p.getByText("Parse & Validasi", { exact: true }).click();
        await p
          .locator("strong")
          .filter({ hasText: /LIP .* Baris 2/ })
          .first()
          .waitFor();
        await p
          .locator("strong")
          .filter({ hasText: /Soal .* Baris 2/ })
          .first()
          .waitFor();
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        );
        console.log("PASS", role, width, "multi-sheet Bank Soal");
      } catch (e) {
        console.log(p.url(), (await p.locator("body").innerText()).slice(-530));
        throw e;
      }
    }
  } finally {
    await b.close();
  }
})();
