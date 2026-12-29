import rows from './campuses.json' with { type: 'json' }

// Public institutional sites verified separately from the admissions catalogue.
const institutions = {
  'institut-agama-hindu-negeri-gde-pudja-mataram': 'https://gdepudja.ac.id/',
  'politeknik-pariwisata-nhi-bandung': 'https://poltekpar-nhi.ac.id/',
  'sekolah-tinggi-agama-hindu-negeri-jawa-dwipa-klaten-jawa-tengah': 'https://stahnjapa.ac.id/'
}
for (const row of rows) row.website ||= institutions[row.slug]

// No automatic publication of bare directory records as standalone pages.
const profiles = rows.filter(c => c.prodi.length || c.um?.length)
const byName = (a, b) => a.localeCompare(b, 'id')
const provinces = [...new Set(rows.map(c => c.provinsi))].sort(byName)
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const logo = (c, size = 32) => '<img class="ptn-logo" src="/ptn-logos/' + (size === 32 ? 's/' : '') + escape(c.slug) +
  '.webp" width="' + size + '" height="' + size + '" alt="" loading="lazy" decoding="async">'
const route = c => '/ptn/' + c.slug
const place = c => c.kota + ', ' + c.provinsi
const region = p => p.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const list = items => '<ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul>'
const link = (href, label) => '<a href="' + escape(href) + '">' + escape(label) + '</a>'
const source = url => link(url, new URL(url).hostname.replace(/^www\./, ''))
const site = c => c.website ? link(c.website, 'Situs ' + c.singkatan) : ''
const courses = c => [...new Set([...c.prodi, ...(c.um || [])].map(n => n.toLowerCase().trim()))]
const courseList = items => list([...items].sort(byName).map(escape))
const date = iso => new Date(iso).toLocaleDateString('id-ID', { dateStyle:'long', timeZone:'UTC' })
const admissions = c => c.jalur.length ? escape(c.jalur.join(' · ')) : 'Jalur belum terverifikasi'
const cta = '<p><a class="btn" href="/register">Daftar untuk memilih PTN impian</a></p>'

function related(c) {
  const names = new Set(courses(c))
  const choices = profiles.filter(p => p !== c).map(p => {
    const common = courses(p).filter(x => names.has(x))
    const local = p.provinsi === c.provinsi
    return { p, common, local, score: common.length + (local ? 5 : 0) + (p.jenis === c.jenis ? 1 : 0) }
  }).sort((a, b) => b.score - a.score || byName(a.p.nama, b.p.nama))
  return list(choices.slice(0, 3).map(({ p, common }) =>
    link(route(p), p.nama) + ' · ' + escape(p.kota) +
    (common.length ? '<br>Program serupa di katalog antara lain ' + escape(common.slice(0, 2).join(' dan ')) + '.' : '')))
}

function profile(c) {
  const count = courses(c).length
  const text = c.nama.length > 46 ? c.singkatan : c.nama + ' (' + c.singkatan + ')'
  return {
    path: route(c),
    heading: c.nama,
    title: c.singkatan + (c.jalur.length ? ' — Program studi dan jalur masuk' : ' — Program studi dan lokasi') + ' | Matriq',
    description: text + ' di ' + place(c) + '. Lihat ' + count + ' nama program studi dan bandingkan kampus terkait.',
    intro: c.singkatan + ' · ' + c.jenis + (c.ptkn ? ' keagamaan negeri' : ' negeri') + ' · ' + place(c),
    lastmod: '2026-12-29',
    schema: {
      '@type':'CollegeOrUniversity', name:c.nama, alternateName:c.singkatan,
      address:{ '@type':'PostalAddress', addressLocality:c.kota, addressRegion:c.provinsi, addressCountry:'ID' },
      ...(c.website ? { url:c.website } : {})
    },
    html: logo(c,80) + '<h2>Jalur masuk ' + escape(c.singkatan) + '</h2><p>' + admissions(c) + '</p>' +
      (c.jalur.length ? '<p>Cocokkan tahun seleksi dan syarat tiap prodi dengan pengumuman kampus. Jalur yang tercatat bisa berubah pada periode berikutnya.</p>' :
        '<p>Periksa pengumuman penerimaan mahasiswa baru di situs kampus untuk mengetahui jalur dan jadwal seleksi tiap program studi.</p>') +
      '<p>' + site(c) + '</p>' +
      (c.prodi.length ? '<h2>Program studi dalam katalog Matriq</h2>' + courseList(c.prodi) : '') +
      (c.um ? '<h2>Pilihan UM-PTKIN 2027</h2>' + courseList(c.um) : '') +
      '<p>Daftar ini hanya mencakup pilihan yang sudah dipetakan di Matriq. Pastikan jenjang dan nama prodi sesuai saat mendaftar.</p>' + cta +
      '<h2>Bandingkan kampus</h2>' + related(c) +
      '<p>' + link('/ptn#' + region(c.provinsi), 'Lihat PTN lain di ' + c.provinsi) + '</p>' +
      '<h2>Sumber data</h2><p>Verifikasi katalog pada ' + date(c.verifikasi) +
      (c.kode ? ' · Kode perguruan tinggi ' + escape(c.kode) : '') + '</p>' + list(c.sumber.map(source))
  }
}

function entry(c) {
  const display = c.nama + ' (' + c.singkatan + ')'
  if (profiles.includes(c)) return link(route(c), display) + ' · ' + escape(c.kota)
  const sources = [site(c), ...c.sumber.slice(1).map(source)].filter(Boolean).join(' · ')
  return '<details><summary>' + escape(display) + ' · ' + escape(c.kota) + '</summary><p>' +
    admissions(c) + (sources ? '<br>' + sources : '') + '</p></details>'
}

const islands = {
  Sumatra: /Aceh|Sumatera|Riau|Bangka|Lampung|Jambi|Bengkulu/,
  Jawa: /Jawa|Jakarta|Banten|Yogyakarta/,
  Kalimantan: /Kalimantan/,
  Sulawesi: /Sulawesi|Gorontalo/,
  'Bali dan Nusa Tenggara': /Bali|Nusa Tenggara/,
  Maluku: /Maluku/,
  Papua: /Papua/
}
const islandLinks = Object.entries(islands).map(([name, pattern]) =>
  '<details><summary>' + name + '</summary><p>' +
  provinces.filter(p => pattern.test(p)).map(p => link('#' + region(p), p)).join(' · ') +
  '</p></details>').join('')

const groups = [
  ['universitas','Universitas negeri', c => c.jenis === 'Universitas'],
  ['institut','Institut negeri', c => c.jenis === 'Institut'],
  ['politeknik','Politeknik negeri', c => c.jenis === 'Politeknik'],
  ['keagamaan','Perguruan tinggi keagamaan negeri', c => c.ptkn]
].map(([slug, label, matches]) => {
  const items = rows.filter(matches)
  const locations = [...new Set(items.map(c => c.provinsi))].sort(byName)
  return {
    path: '/ptn/jenis-' + slug, heading: label + ' di Indonesia',
    title: label + ' per provinsi | Matriq',
    description: 'Bandingkan ' + items.length + ' ' + label.toLowerCase() + ' di ' + locations.length +
      ' provinsi. Cari lokasi kampus, lalu cek pilihan program dan sumber penerimaannya.',
    intro: 'Katalog Matriq mencatat ' + items.length + ' kampus dalam kelompok ini. Pilih provinsi untuk membandingkan kota dan jalur penerimaan yang tersedia.',
    html: '<nav aria-label="Provinsi"><p>' + locations.map(p => link('#' + region(p), p)).join(' · ') + '</p></nav>' +
      locations.map(p => '<h2 id="' + region(p) + '">' + escape(p) + '</h2>' +
        list(items.filter(c => c.provinsi === p).map(c => (profiles.includes(c) ? link(route(c), c.nama) : escape(c.nama)) +
          ' · ' + escape(c.kota) + '<br>' + admissions(c) + (c.website ? ' · ' + site(c) : ''))) +
        '<p>' + link('/ptn#' + region(p), 'Semua jenis PTN di ' + p) + '</p>').join('')
  }
})

const directory = {
  path: '/ptn',
  title: 'Daftar PTN di Indonesia menurut provinsi | Matriq',
  heading: 'Daftar PTN di Indonesia',
  description: 'Temukan ' + rows.length + ' perguruan tinggi negeri di ' + provinces.length + ' provinsi. Cek lokasi, situs kampus, informasi seleksi dan pilihan prodi yang tercatat di Matriq.',
  intro: 'Pilih provinsi atau gunakan fitur cari di browser untuk menemukan kampus berdasarkan singkatan, kota, atau nama lengkap.',
  lastmod: '2026-12-29',
  html: '<p>Katalog ini memuat universitas, institut, politeknik dan sekolah tinggi negeri, termasuk perguruan tinggi keagamaan. Sekolah kedinasan tidak termasuk.</p>' +
    '<p>Buka nama kampus untuk melihat jalur masuk yang tercatat. Untuk ' + profiles.length + ' kampus dengan data prodi, tautan mengarah ke halaman perbandingan program studi.</p>' +
    '<h2>Jenis kampus</h2><p>' + groups.map(g => link(g.path,g.heading)).join(' · ') + '</p><h2>Pulau dan provinsi</h2>' + islandLinks +
    provinces.map(p => '<h2 id="' + region(p) + '">' + escape(p) + '</h2>' +
      '<ul>' + rows.filter(c => c.provinsi === p).map(c => '<li class="ptn-row">' + logo(c) + '<div>' + entry(c) + '</div></li>').join('') + '</ul>').join('') +
    '<h2>Tentang direktori</h2><p>Sumber perguruan tinggi ' + source(rows[0].sumber[0]) +
    '. Verifikasi terakhir pada ' + date(rows.map(c => c.verifikasi).sort().at(-1)) +
    '. Periksa kembali persyaratan seleksi untuk tahun tujuanmu di situs resmi masing-masing kampus.</p>' + cta
}
export default [directory, ...groups, ...profiles.map(profile)]
