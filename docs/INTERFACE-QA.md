# MATRIQ | Antarmuka dan PWA

## Kontrak komponen

Gunakan variabel --learn-* di assets/css/learning.css dan assets/css/system.css. Pakai learning-card untuk panel konten, learning-hero untuk pengantar, mq-toolbar untuk kelompok filter dan tombol, dan sheet dalam halaman komunitas. Gunakan aria-pressed untuk pilihan yang dapat diaktifkan dan aria-current untuk lokasi aktif. Pertahankan label input, nama tombol berikon dan indikator fokus. Gunakan v-app-modal pada dialog khusus dengan tombol Tutup atau Batal, atau dialog native showModal. Dropdown khusus yang sudah memakai v-app-select tetap mengikuti kontrol keyboard bawaannya.

MatriqSkeleton memiliki bentuk dashboard, cards, table, profile, leaderboard dan list. Pakai ready ketika data lama masih terlihat dan paging ketika mengambil halaman lain. Tampilkan error serta tombol ulang yang memanggil operasi baca terkait. Jangan memutar ulang operasi perubahan secara otomatis.

MatriqPagination menerima page berbasis satu, size dan total. Untuk endpoint tanpa total gunakan count dan more bila tersedia. CommunityPager mengubah indeks nol dari API komunitas. Endpoint yang hanya mengirim 20 baris tanpa penanda more dapat menunjukkan satu halaman terakhir kosong. Kontrol per halaman Bank Soal dan Quiz Kilat berada di filter. Gunakan event change dan resize untuk meminta hanya halaman terkait. Perbandingan skor pribadi menggunakan seluruh histori pengguna untuk agregat, grafik dan ekspor lintas halaman.

## Perilaku

- Pilihan tema tersedia saat masuk, di menu profil dan di halaman akun. Sistem mengikuti perubahan perangkat. Script di head membaca preferensi sebelum paint. Jika localStorage diblokir, pilihan berlaku pada tab aktif.
- Tab dan Shift+Tab untuk fokus, Enter atau Spasi untuk tombol, Escape untuk menutup, panah atas dan bawah untuk hasil pencarian menu. Klik tombol pertama saat menavigasi dengan Tab untuk melewati navigasi utama.
- Pengguna siswa bisa menonaktifkan pintasan kuis dan latihan di menu profil. Pada kartu pilihan, A–E, 1–5 atau panah memindahkan fokus. Enter dan Spasi mengonfirmasi. Latihan menyimpan pilihan seperti klik, panah berpindah soal dan Enter melanjutkan setelah tersimpan. Pengumpulan terakhir tetap melalui tombol dan konfirmasi.
- Service worker aktif pada build produksi di HTTPS atau localhost. Cache First untuk bundle Nuxt dan font yang diizinkan, Stale While Revalidate untuk ilustrasi dan ikon, Network First untuk manifest. Navigasi hanya memakai halaman offline bila jaringan gagal. Tidak ada antrean jawaban offline. API, media pengguna, dokumen privat dan permintaan perubahan tidak masuk Cache Storage. [Panduan service worker MDN](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers).
- Versi cache baru dibuat saat build. Update muncul di luar rute sesi. Tab yang meminta update memuat ulang setelah aktivasi. Pastikan hosting menyajikan sw.js dari origin aplikasi dengan MIME JavaScript dan revalidasi. Uji pemasangan aktual di perangkat target setelah deploy.

## Mengulang QA

Di frontend jalankan npm ci, npm run lint, npm run typecheck dan npm run build. Lint memeriksa sintaks dan aturan kesalahan umum ESLint untuk JS, TS dan Vue. Persiapkan server Rust di environment development lokal sesuai tests/isolated.rs, PostgreSQL lokal matriq dengan prasyarat fixture, dan .local/test-password khusus tes di backend-rust. Jangan hubungkan fixture ke produksi.

```powershell
# Terminal backend-rust
$env:CORS_ALLOWED_ORIGINS='http://localhost:3000,http://localhost:34128'
$env:MATRIQ_BROWSER_FIXTURES='1'
$env:MATRIQ_LEARNING='1'
$env:MATRIQ_ROOMS='1'
$env:MATRIQ_SOCIAL='1'
cargo test --offline --test isolated -- --ignored --nocapture

# Terminal frontend
$env:HOST='127.0.0.1'
$env:PORT='34128'
$env:NUXT_PUBLIC_API_BASE='http://localhost:8001/api'
node .output/server/index.mjs

# Terminal kedua frontend dengan Chrome dan Playwright lokal
$env:PLAYWRIGHT_MODULE='../.artifacts/community-test/node_modules/playwright'
$env:BASE_URL='http://localhost:34128'
node tests/motion.cjs
node tests/entry.browser.cjs
$env:MATRIQ_TEST_PASSWORD=(Get-Content -Raw ../backend-rust/.local/test-password).Trim()
node tests/controls.cjs
node tests/question-filters.cjs
Remove-Item Env:MATRIQ_TEST_PASSWORD
node tests/upgrade.cjs
$env:SURVEY='1'
node tests/upgrade.cjs
node tests/community.cjs
# Pengujian dengan Edge dan respons API sintetis
node tests/staff-controls.browser.cjs
```

## Gerak dan navigasi

Token durasi, jarak, easing dan bayangan ada di `assets/css/motion.css`. Untuk kartu baru gunakan `data-reveal="scale"` atau `data-reveal="rise"`. Hindari memasangnya pada kontainer dengan dialog atau kontrol waktu. Tandai sesi aktif dengan `data-focus-session` untuk menonaktifkan reveal dan tombol kembali ke atas. Konten tetap terbaca tanpa JavaScript animasi.

Gunakan `v-app-select` pada select dan `FlyoutPanel` untuk daftar aksi. Keduanya mengukur ruang di atas dan di bawah pemicu saat dibuka. Gunakan `scrollToContent` untuk menuju bagian yang dipilih tanpa mengubah perilaku roda tetikus, sentuhan atau scroll di panel lain.

Saat pengujian manual, periksa fokus setelah Escape, pilihan aktif dan terpilih dengan tombol panah, pengguliran daftar panjang serta posisi setelah Kembali. Ulangi dengan tema gelap, keyboard virtual dan preferensi kurangi gerakan. Pastikan tombol ke atas menghilang saat bantuan dibuka atau sesi kuis dimulai.

PLAYWRIGHT_MODULE menunjuk instalasi lokal relatif terhadap folder tests. Jika Playwright sudah tersedia di node_modules proyek, lewati pengaturan ini. Gunakan fixture baru saat mengulangi alur penulisan. Pengujian lokal mencakup Chrome headless dengan lebar 320, 375, 390, 900, 1280 dan 1366 piksel. Pemeriksaan kontras mengevaluasi teks DOM dengan latar solid. Gradien, gambar, pembaca layar, browser lain, instalasi native dan seluruh keadaan interaktif masih perlu validasi manual untuk [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).
