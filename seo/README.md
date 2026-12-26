# Matriq · Penelusuran organik

## Audit 26 Desember 2026

Pada c6dcd84, Nuxt mengirim kerangka ClientOnly. Beranda anonim menuju login lewat JavaScript. Beranda, profil, login, about dan URL yang tidak ada mengembalikan 200 dengan judul yang sama, tanpa h1, canonical atau JSON-LD pada HTML awal. /sitemap.xml, nama file Google dan /matriq-og.png mengembalikan kerangka yang sama. Robots tidak menunjuk sitemap. Lighthouse 12.8.2 mobile lewat Brave berakhir di /login. SEO 100, aksesibilitas 100, performa 82, LCP 2,84 detik, CLS 0, TBT 463 ms. Halaman tujuan berbeda sesudah rilis.

## Alur publikasi

Nitro merender HTML dari daftar izin di site.mjs. Konten publik tidak membaca sesi, kueri, data akun, atau database saat request. Permintaan privat tetap melalui Nuxt dan otorisasi API Rust. Periksa HTTP 401 pada API, noindex pada halaman internal dan 404 pada slug salah. Google perlu dapat membaca noindex sehingga robots tetap mengizinkan perayapan. Hanya host produksi di build main boleh diindeks. Alias produksi menggunakan redirect permanen untuk konten publik. Preview mengecualikan indeks. Pertahankan file Google dan aturan Git -text.

Tambah artikel beserta contoh yang telah ditinjau di learn.mjs dan hubungkan dari halaman terkait. Sitemap mengikuti registry. Cantumkan lastmod hanya jika tanggal pembaruan konten diketahui. Jalankan node seo/sync-ptn.mjs dari frontend untuk memperbarui snapshot dari katalog Rust dan API publik. Tinjau diff, tanggal, perubahan situs resmi, program dan sumber sebelum commit. Data tanpa prodi ditampilkan dalam direktori. Jangan memasukkan logo dari situs yang belum diverifikasi atau menebak data penerimaan.

Jalankan npm run verify dan npm run build. Jalankan node tests/seo.mjs dengan argumen URL tanpa garis miring terakhir untuk memeriksa build berjalan. Gunakan node tests/seo.browser.cjs dengan argumen yang sama, Playwright dan Brave. Periksa hasil secara manual di perangkat kecil dan pada mode gelap. Verifikasi skema melalui [Schema Validator](https://validator.schema.org/) dan [Rich Results Test](https://search.google.com/test/rich-results). Lolos sintaks tidak menjamin kelayakan fitur Google.

## Pemantauan

Di Search Console periksa sitemap, Pages, Crawl Stats, URL Inspection dan Core Web Vitals per perangkat. Prioritaskan /, /materi-utbk, /bank-soal, /quiz-kilat, /bank-rumus dan /ptn. Periksa laporan performa tiap 28 hari menurut halaman dan kueri dengan peta di keywords.md. Catat klik, tayangan, CTR dan posisi. Perbaiki tautan atau perbedaan canonical sebelum meminta perayapan ulang.

Endpoint /metrics menerima nama tahap atau satu angka Web Vitals tanpa cookie, URL, referer maupun ID dari skrip. Abaikan browser Do Not Track. Di log Vercel bandingkan hit landing, register, registered, started dan result per periode. Ini rasio kejadian agregat lintas kanal, tidak mengatribusikan pendaftaran individual ke kueri. Untuk data lapangan gunakan persentil ke-75 LCP, INP dan CLS saat sampel cukup. Lighthouse mengukur laboratorium. Jangan menyamakan TBT dengan INP.

Rujukan Google Search Central meliputi [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing) dan [data terstruktur](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).
