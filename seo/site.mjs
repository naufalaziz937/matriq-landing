import learn from './learn.mjs'
import campuses from './campuses.mjs'
import style from './style.mjs'

export const origin = 'https://matriqedu.vercel.app'
const name = 'Matriq'
const alternateName = 'Matriq Edu'
const cards = [
  ['bank-soal','Bank Soal','Coba satu soal penalaran dan cek alasan di balik jawabannya.'],
  ['quiz-kilat','Quiz Kilat','Punya waktu sebentar? Uji satu konsep sebelum lanjut belajar.'],
  ['bank-rumus','Bank Rumus','Lihat kapan memakai sebuah rumus dan coba hitung sendiri.'],
  ['materi-utbk','Materi UTBK','Kenali tujuh subtes dan pilih keterampilan yang ingin kamu asah.'],
  ['panduan-belajar','Panduan belajar','Susun jadwal yang memberi ruang untuk mengulang soal yang sulit.'],
  ['ptn','Daftar PTN','Bandingkan pilihan kampus dan cek jalur masuk dari sumber resmi.']
]
const home = {
  path:'/', title:'Matriq — Belajar UTBK 2027 Gratis, Latihan Soal dan Quiz Kilat',
  heading:`Belajar UTBK <mark>gratis</mark> di ${name}`,
  intro:'Coba soal dari tujuh subtes UTBK-SNBT 2027, baca pembahasannya, lalu uji pemahamanmu lewat Quiz Kilat.',
  html:`<h2>Mau mulai dari mana?</h2><div class="grid">${cards.map(([slug,label,desc])=>`<section class="card"><h3><a href="/${slug}">${label}</a></h3><p>${desc}</p></section>`).join('')}</div>
  <section class="panel"><h2>Coba satu soal dulu</h2><p>Harga buku turun 20%, lalu naik 20% dari harga diskon. Apakah harganya kembali seperti semula?</p>
  <details><summary>Lihat cara menghitungnya</summary><p>Misalkan harga awal Rp50.000. Setelah diskon, harganya Rp40.000. Kenaikan 20% dari Rp40.000 hanya Rp8.000. Harga akhirnya Rp48.000, atau 4% lebih murah daripada harga awal.</p></details>
  <a href="/bank-rumus#persentase">Pelajari cara menghitung persentase →</a><p><a href="/kamus-utbk#angka">Apa bedanya dengan poin persentase?</a></p></section>`
}
home.description = home.intro
const about = {
  path:'/tentang-matriq', lastmod:'2026-12-29', title:'Tentang Matriq dan cara belajar bersama teman',
  heading:'Tentang Matriq', intro:'Matriq membantu calon mahasiswa berlatih untuk UTBK-SNBT, mencatat hasil tryout, dan menyiapkan pilihan kampus secara gratis.',
  description:'Kenali cara memakai Matriq untuk belajar mandiri, membentuk kelas bersama teman, dan mengevaluasi hasil latihan UTBK.',
  html:`<h2>Siapa yang menyusun contoh soal?</h2><p>Matriq menyediakan latihan mandiri. Acuan nama subtes dan jumlah soal adalah <a href="https://files.snpmb.id/web2027/Informasi%20SNPMB%202027.pdf#page=23">informasi SNPMB 2027</a>. Contoh publik disusun khusus untuk belajar, terpisah dari bank soal dalam akun.</p>
  <p>Untuk memeriksa pembahasan, hitung kembali dengan cara lain atau cari kalimat yang mendukung simpulan. Jika menemukan kekeliruan, gunakan kanal Bantuan yang tersedia setelah <a href="/login">masuk</a>. Sertakan alamat halaman, potongan soal, dan langkah yang perlu diperiksa. Jangan kirim kata sandi atau data pribadi.</p>
  <h2>Privasi dan penggunaan</h2><p>Kamu bisa membaca materi tanpa akun. Masuk untuk menyimpan progres. Saat membagikan pembahasan, gunakan tautan halaman publik agar riwayat belajar dan data akun tetap pribadi.</p>
  <p>Halaman belajar publik mengirim tahap kunjungan dan metrik kecepatan ke Matriq tanpa menyertakan identitas akun, alamat halaman, atau cookie dalam laporan tersebut. Pengukuran ini dilewati saat sinyal Do Not Track aktif.</p>
  <h2>Belajar mandiri</h2><p>Jika kamu sudah mengikuti tryout di tempat lain, catat skornya di Rekap Tryout. Pilih satu subtes yang ingin kamu perbaiki, lalu bandingkan hasil latihan berikutnya pada topik yang sama.</p><p>Mulai dari <a href="/materi-utbk">materi per subtes</a>. Kerjakan contoh tanpa membuka pembahasan. Jika salah, tulis kembali langkah yang terlewat dan coba soal serupa esok hari.</p>
  <h2>Belajar bersama</h2><p>Setelah masuk, gunakan kelas untuk mengerjakan tugas bersama teman. Bahas alasan memilih jawaban, lalu bandingkan pendekatanmu dengan cara yang dipakai teman.</p>
  <h2>Menentukan tujuan</h2><p>Buka <a href="/ptn">direktori PTN</a> untuk melihat pilihan kampus. Gunakan hasil latihan sebagai bahan evaluasi. Matriq tidak menentukan kelulusan dan tidak mewakili panitia SNPMB.</p>`
}
export const pages = new Map([home,about,...learn,...campuses].map(page=>[page.path,page]))
const esc = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(pages.values(),p=>`<url><loc>${origin}${p.path}</loc>${p.lastmod?`<lastmod>${esc(p.lastmod)}</lastmod>`:''}</url>`).join('\n')}
</urlset>`
export const robots = `User-agent: *
Allow: /
Sitemap: ${origin}/sitemap.xml
`

function verificationTags(config) {
  const entries = [
    ['google-site-verification', config.googleSiteVerification],
    ['msvalidate.01', config.bingSiteVerification]
  ]
  return entries.filter(([,value]) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,256}$/.test(value))
    .map(([key,value]) => '<meta name="' + key + '" content="' + esc(value) + '">').join('')
}

export function render(page, index, verification = {}) {
  const {path,heading,html} = page
  const url = origin + path
  const title = esc(page.title), desc = esc(page.description)
  const root = path === '/'
  const parent = path.includes('/',1) ? pages.get('/'+path.split('/')[1]) : null
  const trail = [home,parent,page].filter((p,i,a)=>p&&a.indexOf(p)===i)
  const graph = root ? [
    {'@type':'Organization','@id':origin+'/#org',name,alternateName,url,logo:origin+'/icon-512.png'},
    {'@type':'WebSite','@id':origin+'/#website',name,alternateName,url,inLanguage:'id-ID',publisher:{'@id':origin+'/#org'}},
    {'@type':'WebApplication','@id':origin+'/#app',publisher:{'@id':origin+'/#org'},name,url,applicationCategory:'EducationalApplication',operatingSystem:'Web',offers:{'@type':'Offer',price:0,priceCurrency:'IDR'},description:page.description}
  ] : [
    {'@type':'BreadcrumbList',itemListElement:trail.map((p,i)=>({'@type':'ListItem',position:i+1,name:i?p.heading:'Beranda',item:origin+p.path}))},
    page.schema || {'@type':path==='/panduan-belajar'||path.startsWith('/materi-utbk/')?'Article':'WebPage',headline:heading,name:heading,url,inLanguage:'id-ID',description:page.description}
  ]
  return `<!doctype html><html lang="id-ID"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${root && index ? verificationTags(verification) : ''}<meta name="application-name" content="${name}"><title>${title}</title><meta name="description" content="${desc}"><meta name="robots" content="${index?'index,follow,max-image-preview:large':'noindex,follow'}">
<link rel="canonical" href="${url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" sizes="192x192" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<meta property="og:locale" content="id_ID"><meta property="og:site_name" content="${name}"><meta property="og:type" content="website">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/matriq-og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Matriq • Belajar UTBK-SNBT gratis">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${origin}/matriq-og.png">
<link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>
<style>${style}header .actions{margin:0}.dark details{color:var(--ink)}</style>
<script>try{const root=document.documentElement,p=localStorage.getItem('matriq-theme');root.classList.toggle('dark',p==='dark'||(p!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches));root.classList.toggle('sun',localStorage.getItem('matriq.cursor')!=='system')}catch{}</script></head>
<body><a class="skip" href="#isi">Lewati ke isi</a><header><a href="/" class="brand"><img src="/icon-192.png" width="44" height="44" alt="">${name}</a>
<nav aria-label="Utama"><a href="/materi-utbk">Materi</a><a href="/bank-soal">Bank Soal</a><a href="/quiz-kilat">Quiz Kilat</a><a href="/ptn">Daftar PTN</a></nav>
<div class="actions"><button type="button" aria-label="Mode gelap" id="mode">◐</button><a class="btn" id="login" href="/login">Masuk</a></div></header>
<main id="isi">${root?`<div class="hero"><div><span class="label">${alternateName} · 2027</span><h1>${heading}</h1><p class="lead">${esc(page.intro)}</p>
<div class="actions"><a href="/register" class="btn primary">Mulai belajar gratis</a><a href="/bank-soal">Coba contoh soal →</a></div></div>
<img width="448" height="448" fetchpriority="high" alt="" srcset="/mascot/duduk-bg-320.webp 320w, /mascot/duduk-bg-448.webp 448w" sizes="(max-width:840px) 290px, 448px" src="/mascot/duduk-bg-448.webp"></div>${html}`:
`<article class="${path==='/ptn'?'wide':''}"><nav class="crumb" aria-label="Jejak halaman">${trail.map((p,i)=>i===trail.length-1?`<span aria-current="page">${esc(heading)}</span>`:`<a href="${p.path}">${i?esc(p.heading):'Beranda'}</a>`).join(' / ')}</nav>
<h1>${esc(heading)}</h1><p class="lead">${esc(page.intro)}</p>${html}
${page.lastmod && !path.startsWith('/ptn') ? '<p><small>Diperbarui <time datetime="'+esc(page.lastmod)+'">'+new Date(page.lastmod).toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'UTC'})+'</time></small></p>' : ''}
<div class="actions"><a href="/register" class="btn primary">Daftar gratis</a><a href="/panduan-belajar">Panduan belajar</a></div></article>`}</main>
<footer><strong>Matriq</strong><a href="/kamus-utbk">Kamus UTBK</a><a href="/tentang-matriq">Tentang Matriq</a><a href="/bank-rumus">Bank Rumus</a><a href="/panduan-belajar">Panduan belajar</a><a href="/faq-utbk">Tanya jawab</a></footer>
<script>
const mode=document.querySelector('#mode'),classes=document.documentElement.classList
mode.setAttribute('aria-pressed',classes.contains('dark'))
mode.onclick=()=>{const dark=classes.toggle('dark');mode.setAttribute('aria-pressed',dark);try{localStorage.setItem('matriq-theme',dark?'dark':'light')}catch{}}
try{if(localStorage.getItem('token')){const link=document.querySelector('#login');link.href='/dashboard';link.textContent='Dasbor'}}catch{}
</script><script type="module" src="/public-vitals.js"></script></body></html>`
}
