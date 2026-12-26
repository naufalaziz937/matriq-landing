// Manual asset build. Run with Playwright available via NODE_PATH and Brave installed.
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '../public')
const embed = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path.join(root, file)).toString('base64')

async function render() {
  const browser = await chromium.launch({
    executablePath: process.env.BRAVE_PATH || 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await page.setContent(`<!doctype html><html lang="id"><style>
      @font-face{font-family:Jakarta;src:url(${embed('fonts/plus-jakarta-sans-latin.woff2','font/woff2')});font-weight:400 800}
      body{margin:0;background:#fff7de;color:#151b45;font:800 94px/1.09 Jakarta;letter-spacing:-4px}
      main{position:absolute;left:68px;top:40px}
      header{display:flex;align-items:center;gap:12px;font-size:48px;letter-spacing:-2px;margin-bottom:36px}
      strong{display:block;color:#285bff;font-weight:800}
      em{display:inline-block;font-style:normal;font-size:84px;background:#ffc443;transform:rotate(-4deg);
        padding:0 26px 17px 21px;border:5px solid;border-radius:24px;box-shadow:7px 8px #151b45;margin-top:24px;letter-spacing:-4px}
      footer{margin-top:58px;font-size:27px;letter-spacing:-.8px;font-weight:700}
      b{color:#285bff;padding:0 9px}
      .art{position:absolute;right:0;bottom:0;clip-path:path('M0 0 H610 V610 H0 Q99 472 4 200 Z')}
      svg{position:absolute;inset:0}
    </style>
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="dot" width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.3" fill="#f2dca5"/>
        </pattern>
        <path id="star" d="M0 -34 Q3 -3 28 0 Q3 3 0 34 Q-3 3 -28 0 Q-3 -3 0 -34Z"/>
      </defs>
      <circle cx="1035" cy="380" r="365" fill="url(#dot)"/>
      <g stroke="#151b45" stroke-width="4" stroke-linejoin="round">
        <use href="#star" transform="translate(708 121) rotate(12)" fill="#ffc443"/>
        <use href="#star" transform="translate(763 83) scale(.54)" fill="#78dcc2"/>
        <use href="#star" transform="translate(1142 210) rotate(8) scale(.76)" fill="#ffc443"/>
      </g>
      <g fill="none" stroke="#151b45" stroke-width="7" stroke-linecap="round">
        <path d="M399 416 Q510 437 601 383 M569 378 L606 378 L599 414"/>
      </g>
    </svg>
    <img class="art" src="${embed('mascot/duduk-bg-448.webp','image/webp')}" width="610" alt="">
    <main>
      <header><img src="${embed('mascot/logo-single.svg','image/svg+xml')}" width="71" alt="">Matriq</header>
      Belajar<strong>UTBK-SNBT</strong><em>gratis!</em>
      <footer>Latihan soal<b>·</b>Quiz Kilat<b>·</b>Bank rumus</footer>
    </main></html>`)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(image => image.decode()))
      if (!document.fonts.check('800 102px Jakarta')) throw Error('Missing brand font')
    })
    await page.screenshot({ path: path.join(root, 'matriq-og.png') })
  } finally {
    await browser.close()
  }
}

render().catch(error => { console.error(error); process.exitCode = 1 })
