# Alat Belajar

Buka **Alat Belajar** di navigasi atau menu **Lainnya**. Halaman `/tools` memakai API Rust dengan sesi akun yang sudah aktif. Untuk staging gunakan frontend `dev-rust`, backend `dev` dan migrasi PostgreSQL 0014–0016 setelah 0013. Jangan jalankan skrip fixture pada database staging.

## Panduan belajar

- Bank Rumus menyediakan 17 contoh awal. Pada Perubahan persentase, ubah angka awal dan akhir untuk melihat hasilnya. Tautan latihan mengarah ke subtes. Tautan Quiz Kilat memilih topik yang sesuai.
- Kamus UTBK mencari judul, kategori dan isi entri, termasuk bentuk tidak baku. Delapan entri awal mencakup risiko, tiga kata depan dan empat istilah Inggris. Kategori kosong menunggu entri yang ditinjau. Riwayat lokal memuat enam istilah terakhir yang dibuka dan bisa dihapus dari kamus.
- Koleksi Saya menyimpan referensi pribadi. Soal latihan dapat disimpan saat mengerjakan atau membaca hasil. Latihan ulang menunggu semua sesi aktif yang memuat soal itu selesai. Simpan kartu Quiz Kilat dari review sesi yang selesai. Kartu memakai nomor sesi dan posisi, sehingga kartu sama dari dua sesi bisa tersimpan terpisah. Materi nonaktif tidak muncul. Latihan ulang tidak memberi XP dan tidak mengubah Buku Kesalahan.
- Matriq Focus mencatat durasi penuh saat sesi selesai. Reset membatalkan sesi. Jeda pendek 5 menit dan jeda panjang 15 menit. Auto-start memerlukan halaman Matriq aktif. Browser yang menangguhkan tab dapat menunda mulai sesi berikutnya. Durasi sesi berjalan mengikuti timestamp server, termasuk setelah reload. Target harian, pilihan durasi dan jeda tersimpan per akun di perangkat. Hari berganti pukul 00.00 WIB. Sesi yang berakhir setelah tengah malam masuk hari selesai. Lencana pertama butuh 15 menit tanpa tambahan XP. Target akademik tetap dihitung dari jawaban.
- Coretan memakai pointer lokal. Menutup panel atau mengubah orientasi mempertahankan goresan. Memuat ulang atau meninggalkan sesi menghapusnya. Urungkan juga bisa membatalkan Bersihkan.
- Wrapped memakai minggu kalender sejak Senin, bulan, tahun atau seluruh riwayat dalam WIB. Hari aktif dihitung dari tanggal unik jawaban, quiz selesai, pertandingan, rekap tryout dan sesi fokus selesai. Akurasi menghitung jawaban benar dibagi semua jawaban yang dinilai di learning_events. Perbaikan berarti soal pernah salah lalu dijawab benar pada periode itu. Skor tryout merupakan nilai tertinggi yang tercatat. XP berasal dari game_rewards. Endless tidak disertakan. Target kampus mengikuti pilihan pertama saat ini.
- Pada **Buat kartu**, pilih maksimal empat statistik. Nama, skor dan kampus disembunyikan secara default. Hapus centang satu statistik jika keempat slot penuh. Gambar dibuat di browser dengan ukuran 1080 × 1920. Tombol Bagikan mengikuti dukungan perangkat. Tidak ada tautan publik otomatis.

## Pengelolaan

Tutor mengelola draf sendiri. Admin mengatur kategori, subtes dan nama topik, memeriksa sumber, meninjau laporan, mengembalikan draf atau menerbitkan materi. Mengedit entri terbit mengembalikannya ke draf. Kategori harus kosong sebelum dihapus.

Gunakan **Unduh template**, isi sheet Referensi sesuai sheet Kategori dan Petunjuk, lalu unggah XLSX hingga 1,4 MB dan 200 baris. Ekspor mengikuti filter dalam bagian berisi maksimal 200 entri. Isi dengan judul sama dalam kategori sama ditolak. Impor hanya membuat draf. Diagram menggunakan Cloudinary yang sudah dikonfigurasi untuk Bank Soal.

Rujukan awal meliputi [KBBI Daring](https://kbbi.kemendikdasmen.go.id/entri/risiko), [EYD V](https://ejaan.kemendikdasmen.go.id/eyd/penulisan-kata/kata-depan/) dan Cambridge Dictionary untuk [affect dan effect](https://dictionary.cambridge.org/grammar/british-grammar/affect-or-effect), [evidence](https://dictionary.cambridge.org/dictionary/english/evidence) dan [carry out](https://dictionary.cambridge.org/dictionary/english/carry-out).

## Verifikasi lokal

Jalankan server pengujian Rust terisolasi sesuai petunjuk repositori API. Aktifkan fixture learning, quiz bank dan rooms. Pada port 18102 jalankan masing-masing skrip Node di tests untuk references, saved, focus dan wrapped. FOCUS_WAIT=1 menambahkan satu menit pengujian waktu nyata. Gunakan fixture baru pada port 8001 dengan MATRIQ_BROWSER_FIXTURES untuk browser, Nuxt build node-server pada port 3000, lalu jalankan `node tests/companion.cjs` dengan MATRIQ_TEST_PASSWORD dari fixture lokal. PLAYWRIGHT_MODULE dapat menunjuk instalasi Playwright bersama. TOOLS_SHOTS=1 menyimpan gambar di direktori Audit-Matriq lokal. Jangan menyertakan token, berkas akun, atau gambar pribadi dalam commit.
