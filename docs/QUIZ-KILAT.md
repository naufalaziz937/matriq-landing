# Quiz Kilat

Buka /quiz setelah masuk. Menu tersedia untuk siswa, Tutor dan Admin. Dashboard dan Study Plan menautkan katalog. Kuis tidak mengubah skor Latihan Soal atau Tryout.

## Komponen

Nuxt memuat halaman per rute. pages/quiz.vue mengatur katalog, filter, histori, sesi aktif dan hasil. KilatCard.vue menerima satu kartu tanpa kunci dan menangani pointer capture, keyboard, opsi dan isian. KilatStudio.vue dimuat terpisah untuk pengelola. Ikon memakai Lucide, maskot berasal dari aset Matriq. Tidak ada dependensi tambahan. Gunakan CSS transform dan prefers-reduced-motion.

Di Rust, src/modules/quiz.rs memakai Principal, role dan pool SQLx yang sama dengan aplikasi. Jalankan migrasi 0007_quiz.sql satu kali setelah migrasi sebelumnya pada PostgreSQL lokal sebelum menjalankan server biasa. Supabase Matriq sudah dimigrasi. Jangan jalankan dua kali. RLS aktif tanpa kebijakan akses browser. Koneksi backend harus dapat mengakses tabel sebagai pemilik atau dengan hak backend yang sesuai.

| Relasi | Isi |
|---|---|
| quiz_nodes | Subtes tanpa induk dan topik berinduk. Nama unik dalam induk. |
| quiz_packs | Topik, pemilik, status, alasan moderasi, revisi serta spesifikasi JSONB berisi konfigurasi dan kartu berurutan. |
| quiz_runs | Snapshot deck privat, mode, indeks lewat panjang daftar jawaban, poin, tanggal WIB dan waktu selesai. Saat selesai, deck dihapus dari snapshot. Riwayat jawaban tetap ada. |
| quiz_memory | Satu baris per siswa, paket dan hash pertanyaan beserta kunci. Level, kesalahan dan waktu pengulangan. |

Indeks mencakup katalog, pemilik, riwayat pengguna, paket, tenggat pengulangan, satu sesi aktif per mode/paket dan satu Daily per siswa per tanggal. Tabel tidak berisi data latihan lama.

## Kontrak

POST /api/quiz memakai Bearer token dan JSON. Respons berhasil memakai success dan data. Gunakan field op berikut. ID berupa angka. Halaman dimulai dari 1 dengan 12 entri per halaman.

| op | Parameter dan aturan |
|---|---|
| catalog | page, category, topic, search, level, az dan filter. Siswa hanya melihat published, Tutor hanya paket miliknya. |
| stats | page. Histori dan agregasi topik sesuai cakupan role. Tutor tidak menerima identitas siswa. |
| start | pack, mode, count opsional untuk paket fleksibel kecuali Daily. Siswa saja. Sesi aktif dalam mode sama dipulihkan. |
| resume | id sesi milik siswa. Server memeriksa tenggat dan mengembalikan posisi terakhir atau hasil. |
| flip | id dan index untuk melihat sisi belakang flashcard aktif. |
| answer | id, index berbasis nol, answer string. Server mengunci baris dan menerima hanya posisi aktif. Retry posisi lama mengembalikan keadaan terkini. |
| node | Khusus Admin. name, parent, id untuk ubah nama, delete untuk hapus jika tidak dirujuk. |
| edit, save | Tutor atau Admin. edit memakai id. save memakai topic dan spec, perubahan memerlukan id dan rev. Duplikasi menyimpan paket baru. |
| status, delete | id dan rev. status memakai status tujuan dan reason untuk penolakan. Gunakan arsip untuk paket dengan riwayat. |
| export, import | cards menjadi XLSX base64 atau file base64 menjadi kartu tervalidasi. Studio menambahkan hasil impor sebelum penyimpanan manual. |

Tutor menyimpan draft, mengirim pending dan memperbaiki rejected. Admin meninjau, menolak dengan alasan, menerbitkan published, menarik menjadi draft atau mengarsipkan archived. Simpan dahulu sebelum mengganti status. Mengedit paket terbit mengembalikannya ke draft. Paket yang ditarik tidak dapat dimulai atau dilanjutkan sampai terbit kembali. Histori selesai tetap milik siswa.

## Kartu dan Excel

Unduh Template Excel di Studio. Sheet pertama memakai type, q, options, key, why dan media. Maksimum 60 kartu, 256 KiB impor. Jangan menyisipkan pemisah | di dalam pilihan. Gunakan URL HTTPS Cloudinary atau unggah lewat endpoint gambar bank soal sesuai role.

| Tipe | Aturan |
|---|---|
| swipe, bool | Dua pilihan. Geser melewati ambang atau pilih tombol/panah. bool memakai Benar dan Salah. |
| choice | 3–5 opsi. Tombol angka atau klik. |
| match | Isikan kiri di options dan kanan di key dengan pemisah garis tegak, sesuai urutan kiri. Sisi kanan diacak. |
| sort | Daftar pilihan dan urutan benar dipisahkan garis tegak. Susun dengan panah. |
| fill | Jawaban teks tunggal, abaikan spasi luar dan kapitalisasi. |
| flash | Balik lalu nilai 1–3. Tanpa poin dan tanpa kontribusi ke penyebut akurasi. |
| calc | Input numerik desimal, koma atau titik. Gunakan notasi Unicode seperti ², × dan √. Tidak ada parser LaTeX. |

Santai tanpa tenggat. Speed menggunakan 10–3600 detik dari server. Jika delayed aktif, skor dan penguasaan dibuka saat selesai. Sisa kartu objektif saat waktu habis dihitung salah saat request berikutnya. Poin benar 1–100 per kartu, salah nol. Kombo adalah rentetan benar tanpa bonus. Akurasi adalah persentase benar atas kartu objektif. Durasi mengukur waktu kalender termasuk jeda. Review memuat kesalahan terakhir. Mastery memilih kartu baru atau jatuh tempo. Benar menaikkan level hingga 5 dengan interval 1, 2, 4, 8, 16 hingga 32 hari. Salah menjadwalkan 10 menit. Daily memakai paket terbit pertama yang dipilih siswa hari itu dan streak tanggal WIB berturut-turut.

## Verifikasi dan benchmark

Gunakan tests/isolated.rs dengan .local/test-password dan database loopback matriq. Jalankan cargo test --locked --test isolated -- --ignored --nocapture. Port 18102 untuk node tests/quiz.mjs. Untuk browser, jalankan proses terpisah dengan MATRIQ_BROWSER_FIXTURES=1 di port 8001 dan Nuxt produksi lokal di localhost:3000. Setel PLAYWRIGHT_MODULE dan MATRIQ_TEST_PASSWORD lokal. Jangan gunakan akun produksi.

- Rust fmt, Clippy, build, delapan unit test lulus, dua tes khusus media diabaikan oleh suite unit. API quiz dan regresi practice lulus. Moderasi, larangan lintas role, kunci, skor, duplikat, tenggat, interval, keunikan Daily dan roundtrip Excel diuji.
- Nuxt build, vue-tsc dan tes proxy lulus. quiz.browser.cjs menguji gesture mouse, touch CDP, keyboard, reload, hasil dan analitik. quiz-studio.browser.cjs menguji Tutor → Admin → siswa pada 390 dan 1366 px dengan delapan tipe. Tujuh benar dan satu refleksi menghasilkan 70 poin dan 100% akurasi. quiz-media.mjs menguji unggah dan URL preview lalu membersihkan media pengujian.
- quiz-recovery.browser.cjs memutus balasan sesudah server menyimpan, mengulang request dan memeriksa skor tepat sekali. Lima navigasi hangat per lebar pada build produksi lokal. 360 px 310, 320, 329, 337, 342 ms. 1366 px 323, 332, 333, 347, 357 ms. Median 329 dan 333 ms. Katalog kecil delapan paket termasuk fixture. Tidak ada baseline /quiz karena rute baru.
- Kontrol regresi login publik Lighthouse mobile lima kali sebelum dan sesudah. Skor median 90 → 90, LCP 2645 → 2807 ms, transfer 264165 → 267201 byte. Baseline historis sebelum instrumentasi vitals. Selisih bukan ukuran biaya kuis yang terisolasi.

## Batasan

Tidak ada benchmark akun riil di Render, perangkat fisik atau uji beban produksi. Uji waktu di atas bukan SLA. Riwayat dan grafik tren menampilkan satu halaman per kali. Penguasaan paket berdasarkan level, sedangkan indikator topik memakai rata-rata akurasi sesi. Analitik mingguan mencakup tujuh hari bergulir. Katalog awal mencakup 7 paket dasar dan 14 kartu untuk 63 topik. Sebagian besar materi masih perlu ditulis dan ditinjau. Pengacakan berlangsung di server. Flashcard menampilkan sisi belakang atas permintaan. Daily tidak menentukan satu paket global. Mode putus koneksi menangani retry dan pemulihan server, tidak menyediakan pengerjaan penuh offline.

## Commit implementasi

- Rust dev — 3e8ae1c API dan skema, 10d1a7e Excel, 98ea08c perlindungan skor dan review, ed763e0 media.
- Nuxt dev-rust — 6363309 gameplay, 8f453cf studio, f1199b7 pengujian sentuhan dan recovery.
