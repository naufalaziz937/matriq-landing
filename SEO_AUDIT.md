# Audit SEO Matriq Edu · 29 Desember 2026

## Ringkasan

Produksi memakai [matriqedu.vercel.app](https://matriqedu.vercel.app/). Inventaris berubah dari 91 menjadi 92 halaman publik setelah penambahan Kamus UTBK. URL lama tetap dipertahankan. Jumlah URL yang disajikan sitemap tidak menunjukkan jumlah halaman yang telah diindeks Google.

| Area | Sebelum | Perubahan |
|---|---|---|
| Kamus | /kamus-utbk mengembalikan 404 | 12 istilah dengan contoh, tautan silang dan soal tentang kenaikan relatif |
| Daftar kampus | 251 logo memakai berkas untuk detail, total 2.031.206 byte | Varian daftar maksimal 64 px, total 562.092 byte. Browser memuat gambar sesuai kebutuhan |
| Metadata PTN | Nama panjang diulang bersama singkatan | Deskripsi lebih singkat untuk nama di atas 46 karakter |
| Verifikasi | Berkas Google tetap tersedia | Berkas identik, tag opsional dibatasi ke beranda produksi dan divalidasi |
| Kualitas | Pemeriksaan internal per URL dan sampel tampilan | Perbandingan judul, deskripsi, OG, JSON-LD dengan respons HTTP. Uji tanpa JS pada 360 dan 1366 px |

## Arsitektur dan batas indeks

Nitro memilih halaman dari daftar izin di seo/site.mjs dan mengirim HTML lengkap sebelum Nuxt melakukan hidrasi aplikasi. Data PTN berasal dari snapshot publik. Tidak ada kueri Supabase atau panggilan Render untuk merender konten. Skrip kecil mengatur tema, tautan akun dan metrik. Aplikasi yang memerlukan autentikasi tetap melewati jalur Nuxt dan otorisasi backend. Jangan memasukkan data akun atau kunci jawaban ke registry.

- Hanya host canonical pada deployment production dari main yang menerima index,follow. X-Robots-Tag untuk rute privat dan API adalah noindex, noarchive. Robots mengizinkan crawler membaca instruksi tersebut.
- matriq-utbk.vercel.app mengalihkan halaman publik langsung ke URL canonical melalui 308. Jangan mengalihkan semua rute autentikasi atau menonaktifkan Express.
- matriq-rust.vercel.app adalah Preview aktif dengan noindex dan canonical produksi. Staging tetap memakai Deployment Protection. Sitemap dan robots di alias menunjuk produksi.
- Setiap halaman memiliki satu H1, canonical, metadata berbagi, JSON-LD dan tautan HTML. Uji penelusuran dari beranda mendeteksi halaman yatim. URL tak dikenal diuji terhadap HTTP 404. File HTML Google dilindungi pemeriksaan SHA-256.
- Logo 251 kampus tersedia di direktori. Sebanyak 71 profil memiliki data prodi. Jangkar provinsi, wilayah dan nama prodi di profil menghindari duplikasi halaman tipis. Jangan menerbitkan passing grade atau prediksi kelulusan.

## Pengukuran

Lighthouse mobile melalui Brave, satu pengamatan per halaman pada production sebelum perubahan. Angka laboratorium dapat berubah karena kondisi CPU, cache dan jaringan. Skor SEO tidak mengukur ranking. INP hanya dinilai dari interaksi nyata, bukan TBT.

| Halaman | Performa | SEO | Aksesibilitas | LCP | CLS |
|---|---:|---:|---:|---:|---:|
| Beranda, hasil rilis sebelumnya | 96 | 100 | 100 | 1,4 dtk | 0 |
| Materi UTBK | 99 | 100 | 100 | 1,19 dtk | 0 |
| Bank Soal | 100 | 100 | 100 | 1,08 dtk | 0 |
| Quiz Kilat | 100 | 100 | 100 | 1,10 dtk | 0 |
| Bank Rumus | 99 | 100 | 100 | 1,08 dtk | 0 |
| PTN | 90 | 100 | 100 | 1,63 dtk | 0 |

Setelah perubahan, Playwright membuka 92 URL pada 360 dan 1366 px tanpa JavaScript dan tanpa akses backend. Uji terpisah dengan JavaScript pada 375, 768, dan 1366 px memeriksa tema, keyboard dan tata letak. Beranda lokal mencatat CLS 0 di tiga ukuran. Total berkas untuk daftar kampus turun 72,3% tanpa mengubah gambar detail.

Uji Preview pada lebar 375 px menemukan CLS 0,121 di daftar institut. Penundaan font 650 ms mereproduksi pergeseran tautan provinsi. Dengan font-display optional, browser mempertahankan font sistem saat Jakarta terlambat. Uji pembanding menghasilkan CLS 0. Font Jakarta tetap dipramuat.

Lighthouse mendeteksi pemborosan gambar dan ukuran DOM di direktori. Prioritaskan pemantauan PTN sesudah rilis. Bandingkan p75 pengguna aktual dengan target LCP 2,5 detik, INP 200 ms, CLS 0,1 bila sampel mencukupi.

## Google dan Bing

Pemilik melaporkan verifikasi Google sebelumnya berhasil. Sesi ini tidak memiliki laporan Search Console terotorisasi. Pertahankan metode file. Jangan mengubah nama atau isi [google4d62592fd84e9b77.html](https://matriqedu.vercel.app/google4d62592fd84e9b77.html).

1. Di [Search Console](https://search.google.com/search-console) pilih properti URL Prefix persis https://matriqedu.vercel.app/ dan periksa Setelan → Verifikasi kepemilikan. Jika perlu memverifikasi ulang, gunakan file HTML asli dan ikuti [panduan Google](https://support.google.com/webmasters/answer/9008080).
2. Periksa tanggal pembacaan dan kesalahan [sitemap.xml](https://matriqedu.vercel.app/sitemap.xml). Jangan mengirim ulang sitemap yang sudah berhasil tanpa alasan. Periksa [robots.txt](https://matriqedu.vercel.app/robots.txt).
3. Inspeksi URL beranda dan /kamus-utbk. Bandingkan canonical yang dipilih Google, respons live dan hasil indeks. Gunakan Minta Pengindeksan sekali untuk perubahan penting bila perlu. Saat kuota habis, tunggu perayapan normal. [Panduan perayapan ulang](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
4. Bing opsional. Tambahkan properti di [Bing Webmaster Tools](https://www.bing.com/webmasters/), pilih metode HTML dan simpan hanya isi content dari msvalidate.01 ke NUXT_BING_SITE_VERIFICATION di Vercel Production. Deploy ulang, pastikan tag tersedia sekali di HTML awal beranda dan pilih Verify. Biarkan kosong jika tidak dipakai. NUXT_GOOGLE_SITE_VERIFICATION juga dibiarkan kosong karena metode file dipertahankan.
5. Ekspor 28 hari sebelum rilis dan bandingkan sesudah 28 hari penuh per halaman, kueri dan perangkat. Pisahkan kueri Matriq, Matriq Edu, Matriq UTBK dan Matriq SNBT dengan filter merek dari kueri generik. Pantau klik, tayangan, CTR, posisi rata-rata, alasan pengecualian dan Core Web Vitals. Tidak ada angka trafik, konversi atau peringkat yang diasumsikan.

## Strategi konten dan validasi

Pada hari ke-7 tinjau indeks Kamus. Hari ke-14 cek kueri yang menjangkau dua URL untuk maksud sama, lalu perjelas judul dan tautan alih-alih membuat halaman baru. Hari ke-30 pilih topik dengan tayangan tinggi dan CTR rendah untuk ditinjau tutor. Prioritaskan latihan berbasis bukti LIP, konjungsi PBM dan perubahan persen. Hari ke-90 ukur trafik nonmerek, rujukan komunitas dan halaman tujuan. Bagikan materi yang ditinjau hanya lewat kanal yang disetujui. Lihat [strategi 90 hari](seo/phase-2.md) dan [acuan SNPMB](https://files.snpmb.id/web2027/Informasi%20SNPMB%202027.pdf#page=23).

Jalankan npm run verify dan npm run build. Dengan Playwright dan Brave tersedia, jalankan node tests/seo.mjs, node tests/seo.browser.cjs dan node tests/seo-static.cjs, masing-masing diikuti URL dasar tanpa slash akhir. Tes terakhir mematikan JavaScript dan memblokir permintaan API serta origin lain. Pemeriksaan tautan otomatis mencakup tujuan internal dan fragmen, bukan jaminan ketersediaan situs institusi eksternal.

## Peta kueri dan daftar URL layak indeks

Satu tujuan utama per URL. Nama universitas dan prodi menargetkan pencarian kampus tertentu. Daftar umum tetap menjadi tujuan pencarian lintas provinsi.

| URL | Kueri atau kebutuhan utama |
|---|---|
| [/](https://matriqedu.vercel.app/) | Matriq, Matriq Edu, Matriq UTBK, Matriq SNBT, website belajar UTBK gratis |
| [/tentang-matriq](https://matriqedu.vercel.app/tentang-matriq) | Tentang Matriq dan cara menggunakan Rekap Tryout |
| [/kamus-utbk](https://matriqedu.vercel.app/kamus-utbk) | Kamus UTBK, arti istilah penalaran dan literasi |
| [/materi-utbk](https://matriqedu.vercel.app/materi-utbk) | Belajar UTBK 2027, persiapan SNBT 2027 dan pilihan subtes |
| [/materi-utbk/penalaran-umum](https://matriqedu.vercel.app/materi-utbk/penalaran-umum) | Latihan soal penalaran umum UTBK dan simpulan |
| [/materi-utbk/pengetahuan-dan-pemahaman-umum](https://matriqedu.vercel.app/materi-utbk/pengetahuan-dan-pemahaman-umum) | Contoh soal PPU UTBK tentang makna kata |
| [/materi-utbk/pemahaman-bacaan-dan-menulis](https://matriqedu.vercel.app/materi-utbk/pemahaman-bacaan-dan-menulis) | Latihan soal PBM UTBK tentang konjungsi |
| [/materi-utbk/pengetahuan-kuantitatif](https://matriqedu.vercel.app/materi-utbk/pengetahuan-kuantitatif) | Latihan soal PK tentang pecahan dan persentase |
| [/materi-utbk/literasi-ilmu-pengetahuan](https://matriqedu.vercel.app/materi-utbk/literasi-ilmu-pengetahuan) | Latihan soal literasi ilmu pengetahuan dan interpretasi bukti |
| [/materi-utbk/literasi-bahasa-inggris](https://matriqedu.vercel.app/materi-utbk/literasi-bahasa-inggris) | Latihan soal literasi bahasa Inggris dan inferensi |
| [/materi-utbk/penalaran-matematika](https://matriqedu.vercel.app/materi-utbk/penalaran-matematika) | Latihan soal penalaran matematika tentang skala |
| [/panduan-belajar](https://matriqedu.vercel.app/panduan-belajar) | Cara belajar UTBK dari nol, strategi belajar UTBK mandiri |
| [/bank-rumus](https://matriqedu.vercel.app/bank-rumus) | Bank rumus UTBK, rumus pengetahuan kuantitatif UTBK |
| [/bank-soal](https://matriqedu.vercel.app/bank-soal) | Latihan soal UTBK gratis, bank soal UTBK campuran |
| [/quiz-kilat](https://matriqedu.vercel.app/quiz-kilat) | Matriq Quiz Kilat, quiz UTBK interaktif |
| [/faq-utbk](https://matriqedu.vercel.app/faq-utbk) | Pertanyaan umum SNBT dan cara mulai latihan |
| [/ptn](https://matriqedu.vercel.app/ptn) | Daftar PTN Indonesia per pulau dan provinsi |
| [/ptn/jenis-universitas](https://matriqedu.vercel.app/ptn/jenis-universitas) | Universitas negeri di Indonesia per provinsi |
| [/ptn/jenis-institut](https://matriqedu.vercel.app/ptn/jenis-institut) | Institut negeri di Indonesia per provinsi |
| [/ptn/jenis-politeknik](https://matriqedu.vercel.app/ptn/jenis-politeknik) | Politeknik negeri di Indonesia per provinsi |
| [/ptn/jenis-keagamaan](https://matriqedu.vercel.app/ptn/jenis-keagamaan) | Perguruan tinggi keagamaan negeri di Indonesia per provinsi |
| [/ptn/institut-agama-islam-negeri-bone](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-bone) | Pilihan program studi di Institut Agama Islam Negeri Bone |
| [/ptn/institut-agama-islam-negeri-curup](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-curup) | Pilihan program studi di Institut Agama Islam Negeri Curup |
| [/ptn/institut-agama-islam-negeri-datuk-laksemana-bengkalis](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-datuk-laksemana-bengkalis) | Pilihan program studi di Institut Agama Islam Negeri Datuk Laksemana Bengkalis |
| [/ptn/institut-agama-islam-negeri-fattahul-muluk-papua](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-fattahul-muluk-papua) | Pilihan program studi di Institut Agama Islam Negeri Fattahul Muluk Papua |
| [/ptn/institut-agama-islam-negeri-kerinci](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-kerinci) | Pilihan program studi di Institut Agama Islam Negeri Kerinci |
| [/ptn/institut-agama-islam-negeri-langsa](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-langsa) | Pilihan program studi di Institut Agama Islam Negeri Langsa |
| [/ptn/institut-agama-islam-negeri-manado](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-manado) | Pilihan program studi di Institut Agama Islam Negeri Manado |
| [/ptn/institut-agama-islam-negeri-parepare](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-parepare) | Pilihan program studi di Institut Agama Islam Negeri Parepare |
| [/ptn/institut-agama-islam-negeri-pontianak](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-pontianak) | Pilihan program studi di Institut Agama Islam Negeri Pontianak |
| [/ptn/institut-agama-islam-negeri-sorong](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-sorong) | Pilihan program studi di Institut Agama Islam Negeri Sorong |
| [/ptn/institut-agama-islam-negeri-syaikh-abdurrahman-siddik-bangka-belitung](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-syaikh-abdurrahman-siddik-bangka-belitung) | Pilihan program studi di Institut Agama Islam Negeri Syaikh Abdurrahman Siddik Bangka Belitung |
| [/ptn/institut-agama-islam-negeri-takengon](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-takengon) | Pilihan program studi di Institut Agama Islam Negeri Takengon |
| [/ptn/institut-agama-islam-negeri-ternate](https://matriqedu.vercel.app/ptn/institut-agama-islam-negeri-ternate) | Pilihan program studi di Institut Agama Islam Negeri Ternate |
| [/ptn/institut-pertanian-bogor](https://matriqedu.vercel.app/ptn/institut-pertanian-bogor) | Pilihan program studi di Institut Pertanian Bogor |
| [/ptn/institut-seni-budaya-indonesia-bandung](https://matriqedu.vercel.app/ptn/institut-seni-budaya-indonesia-bandung) | Pilihan program studi di Institut Seni Budaya Indonesia Bandung |
| [/ptn/institut-teknologi-bandung](https://matriqedu.vercel.app/ptn/institut-teknologi-bandung) | Pilihan program studi di Institut Teknologi Bandung |
| [/ptn/politeknik-manufaktur-bandung](https://matriqedu.vercel.app/ptn/politeknik-manufaktur-bandung) | Pilihan program studi di Politeknik Manufaktur Bandung |
| [/ptn/politeknik-negeri-bandung](https://matriqedu.vercel.app/ptn/politeknik-negeri-bandung) | Pilihan program studi di Politeknik Negeri Bandung |
| [/ptn/politeknik-negeri-indramayu](https://matriqedu.vercel.app/ptn/politeknik-negeri-indramayu) | Pilihan program studi di Politeknik Negeri Indramayu |
| [/ptn/politeknik-negeri-subang](https://matriqedu.vercel.app/ptn/politeknik-negeri-subang) | Pilihan program studi di Politeknik Negeri Subang |
| [/ptn/sekolah-tinggi-agama-islam-negeri-majene](https://matriqedu.vercel.app/ptn/sekolah-tinggi-agama-islam-negeri-majene) | Pilihan program studi di Sekolah Tinggi Agama Islam Negeri Majene |
| [/ptn/sekolah-tinggi-agama-islam-negeri-mandailing-natal](https://matriqedu.vercel.app/ptn/sekolah-tinggi-agama-islam-negeri-mandailing-natal) | Pilihan program studi di Sekolah Tinggi Agama Islam Negeri Mandailing Natal |
| [/ptn/sekolah-tinggi-agama-islam-negeri-sultan-abdurrahman-kepulauan-riau](https://matriqedu.vercel.app/ptn/sekolah-tinggi-agama-islam-negeri-sultan-abdurrahman-kepulauan-riau) | Pilihan program studi di Sekolah Tinggi Agama Islam Negeri Sultan Abdurrahman Kepulauan Riau |
| [/ptn/sekolah-tinggi-agama-islam-negeri-teungku-dirundeng-meulaboh](https://matriqedu.vercel.app/ptn/sekolah-tinggi-agama-islam-negeri-teungku-dirundeng-meulaboh) | Pilihan program studi di Sekolah Tinggi Agama Islam Negeri Teungku Dirundeng Meulaboh |
| [/ptn/universitas-indonesia](https://matriqedu.vercel.app/ptn/universitas-indonesia) | Pilihan program studi di Universitas Indonesia |
| [/ptn/universitas-islam-negeri-abdul-muthalib-sangadji-ambon](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-abdul-muthalib-sangadji-ambon) | Pilihan program studi di Universitas Islam Negeri Abdul Muthalib Sangadji Ambon |
| [/ptn/universitas-islam-negeri-alauddin-makassar](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-alauddin-makassar) | Pilihan program studi di Universitas Islam Negeri Alauddin Makassar |
| [/ptn/universitas-islam-negeri-antasari-banjarmasin](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-antasari-banjarmasin) | Pilihan program studi di Universitas Islam Negeri Antasari Banjarmasin |
| [/ptn/universitas-islam-negeri-ar-raniry-banda-aceh](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-ar-raniry-banda-aceh) | Pilihan program studi di Universitas Islam Negeri Ar-Raniry Banda Aceh |
| [/ptn/universitas-islam-negeri-datokarama-palu](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-datokarama-palu) | Pilihan program studi di Universitas Islam Negeri Datokarama Palu |
| [/ptn/universitas-islam-negeri-fatmawati-sukarno-bengkulu](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-fatmawati-sukarno-bengkulu) | Pilihan program studi di Universitas Islam Negeri Fatmawati Sukarno Bengkulu |
| [/ptn/universitas-islam-negeri-imam-bonjol-padang](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-imam-bonjol-padang) | Pilihan program studi di Universitas Islam Negeri Imam Bonjol Padang |
| [/ptn/universitas-islam-negeri-jurai-siwo-lampung](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-jurai-siwo-lampung) | Pilihan program studi di Universitas Islam Negeri Jurai Siwo Lampung |
| [/ptn/universitas-islam-negeri-k-h-abdurrahman-wahid-pekalongan](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-k-h-abdurrahman-wahid-pekalongan) | Pilihan program studi di Universitas Islam Negeri K.H. Abdurrahman Wahid Pekalongan |
| [/ptn/universitas-islam-negeri-kendari](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-kendari) | Pilihan program studi di Universitas Islam Negeri Kendari |
| [/ptn/universitas-islam-negeri-kiai-ageng-muhammad-besari-ponorogo](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-kiai-ageng-muhammad-besari-ponorogo) | Pilihan program studi di Universitas Islam Negeri Kiai Ageng Muhammad Besari Ponorogo |
| [/ptn/universitas-islam-negeri-kiai-haji-achmad-siddiq-jember](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-kiai-haji-achmad-siddiq-jember) | Pilihan program studi di Universitas Islam Negeri Kiai Haji Achmad Siddiq Jember |
| [/ptn/universitas-islam-negeri-madura](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-madura) | Pilihan program studi di Universitas Islam Negeri Madura |
| [/ptn/universitas-islam-negeri-mahmud-yunus-batusangkar](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-mahmud-yunus-batusangkar) | Pilihan program studi di Universitas Islam Negeri Mahmud Yunus Batusangkar |
| [/ptn/universitas-islam-negeri-mataram](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-mataram) | Pilihan program studi di Universitas Islam Negeri Mataram |
| [/ptn/universitas-islam-negeri-maulana-malik-ibrahim-malang](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-maulana-malik-ibrahim-malang) | Pilihan program studi di Universitas Islam Negeri Maulana Malik Ibrahim Malang |
| [/ptn/universitas-islam-negeri-palangka-raya](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-palangka-raya) | Pilihan program studi di Universitas Islam Negeri Palangka Raya |
| [/ptn/universitas-islam-negeri-palopo](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-palopo) | Pilihan program studi di Universitas Islam Negeri Palopo |
| [/ptn/universitas-islam-negeri-profesor-k-h-saifuddin-zuhri-purwokerto](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-profesor-k-h-saifuddin-zuhri-purwokerto) | Pilihan program studi di Universitas Islam Negeri Profesor K.H. Saifuddin Zuhri Purwokerto |
| [/ptn/universitas-islam-negeri-raden-fatah-palembang](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-raden-fatah-palembang) | Pilihan program studi di Universitas Islam Negeri Raden Fatah Palembang |
| [/ptn/universitas-islam-negeri-raden-intan-lampung](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-raden-intan-lampung) | Pilihan program studi di Universitas Islam Negeri Raden Intan Lampung |
| [/ptn/universitas-islam-negeri-raden-mas-said-surakarta](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-raden-mas-said-surakarta) | Pilihan program studi di Universitas Islam Negeri Raden Mas Said Surakarta |
| [/ptn/universitas-islam-negeri-salatiga](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-salatiga) | Pilihan program studi di Universitas Islam Negeri Salatiga |
| [/ptn/universitas-islam-negeri-sayyid-ali-rahmatullah-tulungagung](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sayyid-ali-rahmatullah-tulungagung) | Pilihan program studi di Universitas Islam Negeri Sayyid Ali Rahmatullah Tulungagung |
| [/ptn/universitas-islam-negeri-siber-syekh-nurjati-cirebon](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-siber-syekh-nurjati-cirebon) | Pilihan program studi di Universitas Islam Negeri Siber Syekh Nurjati Cirebon |
| [/ptn/universitas-islam-negeri-sjech-m-djamil-djambek-bukittinggi](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sjech-m-djamil-djambek-bukittinggi) | Pilihan program studi di Universitas Islam Negeri Sjech M. Djamil Djambek Bukittinggi |
| [/ptn/universitas-islam-negeri-sultan-aji-muhammad-idris-samarinda](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sultan-aji-muhammad-idris-samarinda) | Pilihan program studi di Universitas Islam Negeri Sultan Aji Muhammad Idris Samarinda |
| [/ptn/universitas-islam-negeri-sultan-amai-gorontalo](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sultan-amai-gorontalo) | Pilihan program studi di Universitas Islam Negeri Sultan Amai Gorontalo |
| [/ptn/universitas-islam-negeri-sultan-maulana-hasanuddin-banten](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sultan-maulana-hasanuddin-banten) | Pilihan program studi di Universitas Islam Negeri Sultan Maulana Hasanuddin Banten |
| [/ptn/universitas-islam-negeri-sultan-syarif-kasim-riau](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sultan-syarif-kasim-riau) | Pilihan program studi di Universitas Islam Negeri Sultan Syarif Kasim Riau |
| [/ptn/universitas-islam-negeri-sultanah-nahrasiyah-lhokseumawe](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sultanah-nahrasiyah-lhokseumawe) | Pilihan program studi di Universitas Islam Negeri Sultanah Nahrasiyah Lhokseumawe |
| [/ptn/universitas-islam-negeri-sulthan-thaha-saifuddin-jambi](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sulthan-thaha-saifuddin-jambi) | Pilihan program studi di Universitas Islam Negeri Sulthan Thaha Saifuddin Jambi |
| [/ptn/universitas-islam-negeri-sumatera-utara-medan](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sumatera-utara-medan) | Pilihan program studi di Universitas Islam Negeri Sumatera Utara Medan |
| [/ptn/universitas-islam-negeri-sunan-ampel-surabaya](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sunan-ampel-surabaya) | Pilihan program studi di Universitas Islam Negeri Sunan Ampel Surabaya |
| [/ptn/universitas-islam-negeri-sunan-gunung-djati-bandung](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sunan-gunung-djati-bandung) | Pilihan program studi di Universitas Islam Negeri Sunan Gunung Djati Bandung |
| [/ptn/universitas-islam-negeri-sunan-kalijaga-yogyakarta](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sunan-kalijaga-yogyakarta) | Pilihan program studi di Universitas Islam Negeri Sunan Kalijaga Yogyakarta |
| [/ptn/universitas-islam-negeri-sunan-kudus](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-sunan-kudus) | Pilihan program studi di Universitas Islam Negeri Sunan Kudus |
| [/ptn/universitas-islam-negeri-syarif-hidayatullah-jakarta](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-syarif-hidayatullah-jakarta) | Pilihan program studi di Universitas Islam Negeri Syarif Hidayatullah Jakarta |
| [/ptn/universitas-islam-negeri-syekh-ali-hasan-ahmad-addary-padangsidimpuan](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-syekh-ali-hasan-ahmad-addary-padangsidimpuan) | Pilihan program studi di Universitas Islam Negeri Syekh Ali Hasan Ahmad Addary Padangsidimpuan |
| [/ptn/universitas-islam-negeri-syekh-wasil-kediri](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-syekh-wasil-kediri) | Pilihan program studi di Universitas Islam Negeri Syekh Wasil Kediri |
| [/ptn/universitas-islam-negeri-walisongo-semarang](https://matriqedu.vercel.app/ptn/universitas-islam-negeri-walisongo-semarang) | Pilihan program studi di Universitas Islam Negeri Walisongo Semarang |
| [/ptn/universitas-negeri-surabaya](https://matriqedu.vercel.app/ptn/universitas-negeri-surabaya) | Pilihan program studi di Universitas Negeri Surabaya |
| [/ptn/universitas-padjadjaran](https://matriqedu.vercel.app/ptn/universitas-padjadjaran) | Pilihan program studi di Universitas Padjadjaran |
| [/ptn/universitas-pendidikan-indonesia](https://matriqedu.vercel.app/ptn/universitas-pendidikan-indonesia) | Pilihan program studi di Universitas Pendidikan Indonesia |
| [/ptn/universitas-siliwangi](https://matriqedu.vercel.app/ptn/universitas-siliwangi) | Pilihan program studi di Universitas Siliwangi |
| [/ptn/universitas-singaperbangsa-karawang](https://matriqedu.vercel.app/ptn/universitas-singaperbangsa-karawang) | Pilihan program studi di Universitas Singaperbangsa Karawang |
