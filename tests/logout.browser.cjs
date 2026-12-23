const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = "http://localhost:3000",
  api = "http://localhost:8001/api";
const roles = ["siswa", "tutor", "admin"];
async function login(p, name) {
  await p.locator("[type=email]").fill(name + "@example.test");
  await p.locator("[type=password]").fill(process.env.MATRIQ_TEST_PASSWORD);
  await p.locator("button[type=submit]").click();
  await p.waitForURL("**/dashboard");
  await p.getByLabel("Buka menu profil").waitFor();
  await p.waitForLoadState("networkidle");
  assert.equal(
    (await p.evaluate(() => JSON.parse(localStorage.user))).nama,
    name,
  );
}
async function check(b, role, mode) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    const errors = [];
    let started = false,
      count = 0,
      refetch = 0;
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() === 401) errors.push(r.url());
    });
    let release, received;
    const hold = new Promise((r) => (release = r)),
      pending = new Promise((r) => (received = r));
    await p.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (![base, "http://localhost:8001"].includes(u.origin)) return r.abort();
      if (u.pathname === "/api/auth/logout") {
        count++;
        if (mode === "failure") return r.abort("failed");
        if (mode === "slow") await hold;
      }
      if (started && u.pathname.includes("dashboard")) refetch++;
      if (u.search === "?inflight") {
        received();
        await hold;
      }
      return r.continue();
    });
    await p.goto(base + "/login", { waitUntil: "networkidle" });
    await login(p, role);
    if (mode === "failure")
      await p.goto(base + "/profile", { waitUntil: "networkidle" });
    const token = await p.evaluate(() => localStorage.token);
    const profile = p.getByLabel("Buka menu profil");
    await profile.click();
    const logout = p.getByRole("button", { name: "Logout", exact: true });
    await logout.waitFor();
    const shot = async (step) => {
      if (mode === "slow" && process.env.SUPPORT_SHOTS)
        await p.screenshot({
          path:
            process.env.SUPPORT_SHOTS + "/logout-" + role + "-" + step + ".png",
        });
    };
    await shot("1");
    if (mode === "slow") {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 180,
        downloadThroughput: 750000,
        uploadThroughput: 250000,
      });
      await p.evaluate(
        (api) => {
          window.pending = fetch(api + "?inflight", {
            headers: { Authorization: "Bearer " + localStorage.token },
          }).then(
            () => false,
            (e) => e.name === "AbortError",
          );
        },
        api + (role === "siswa" ? "/user/dashboard" : "/auth/me"),
      );
      await pending;
    }
    await p.evaluate(() => {
      const button = () =>
        document.querySelector('[aria-label="Buka menu profil"]');
      const snapshot = () =>
        [
          button()?.innerText,
          button()?.querySelector("img")?.src,
          document.querySelectorAll(
            'main .animate-pulse, main [aria-busy="true"],main .skeleton',
          ).length,
        ].join("|");
      const initial = snapshot();
      window.flashes = [];
      window.stopMonitor = new MutationObserver(() => {
        if (button() && snapshot() !== initial) window.flashes.push(snapshot());
      });
      window.stopMonitor.observe(document.body, {
        childList: true,
        attributes: true,
        characterData: true,
        subtree: true,
      });
    });
    started = true;
    await logout.evaluate((el) => {
      el.click();
      el.click();
    });
    if (mode === "slow") {
      await p
        .waitForRequest("**/api/auth/logout", { timeout: 1500 })
        .catch(() => {});
      await profile.waitFor();
      await shot("2");
      assert.equal(count, 1);
      release();
    }
    await p.waitForURL("**/login");
    await p.locator("[type=email]").waitFor();
    await shot("3");
    assert.equal(count, 1);
    assert.equal(refetch, 0);
    assert.deepEqual(
      await p.evaluate(() => {
        window.stopMonitor.disconnect();
        return window.flashes;
      }),
      [],
    );
    assert(
      await p.evaluate(
        () =>
          !localStorage.token &&
          !localStorage.user &&
          !localStorage.justLoggedIn,
      ),
    );
    if (mode === "slow") assert(await p.evaluate(() => window.pending));
    if (mode === "failure") {
      await p.getByText(/Server belum mengonfirmasi/).waitFor();
      await ctx.request.post(api + "/auth/logout", {
        headers: { Origin: base, "X-Matriq-CSRF": "1" },
      });
    } else {
      const res = await ctx.request.get(api + "/auth/me", {
        headers: { Authorization: "Bearer " + token },
      });
      assert.equal(res.status(), 401);
      assert.equal(
        (await ctx.cookies(api + "/auth/refresh")).filter((c) => c.httpOnly)
          .length,
        0,
      );
    }
    await p.goBack({ waitUntil: "domcontentloaded" });
    await p.waitForURL("**/login");
    await p.locator("[type=email]").waitFor();
    assert.equal(await profile.count(), 0);
    started = false;
    await login(p, roles[(roles.indexOf(role) + 1) % roles.length]);
    assert.deepEqual(errors, []);
    console.log("PASS", role, mode);
  } finally {
    await ctx.close();
  }
}
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const role of roles)
      for (const mode of ["slow", "normal", "failure"])
        await check(b, role, mode);
  } finally {
    await b.close();
  }
})();
