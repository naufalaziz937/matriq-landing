# Matriq · pengukuran organik 29 Desember 2026

## Titik awal

Beranda produksi sebelum perubahan menyajikan satu WebSite bernama Matriq, judul bermerek, og:site_name dan canonical yang benar. Manifest memakai nama lebih panjang. WebSite belum punya ID stabil atau nama alternatif. Google dapat menggunakan sinyal lain, termasuk rujukan eksternal. Tanpa hasil inspeksi indeks, penyebab label Vercel tidak dapat dipastikan. Pertahankan satu nama di seluruh kanal dan periksa kembali setelah perayapan ulang. [Panduan nama situs Google](https://developers.google.com/search/docs/appearance/site-names).

Uji HTTP pada 87 URL awal lulus. Lighthouse mobile Brave beranda memberi SEO 100, aksesibilitas 100, performa 85, LCP 1,3 dtk, CLS 0, TBT 560 md. Beban waktu utama terukur pada tata letak dan pekerjaan tanpa atribusi. Jangan menyamakan TBT dengan INP. Halaman publik memakai HTML langsung tanpa mengambil data sesi atau menunggu API. Pantau apakah penggantian font, ukuran gambar dan cache aset memengaruhi hasil pada kunjungan pertama.

## Perbandingan hasil pencarian web

Uji Chrome tanpa JavaScript di jaringan yang sama. Angka berikut adalah waktu pengamatan setelah DOM siap dalam milidetik, pertama lalu ulang. Satu sampel per ukuran, dengan koneksi dan beban mesin yang bisa berubah. Tidak ada data volume, posisi Google atau backlink terverifikasi.

| Halaman | 390 px | 1366 px | Tujuan dan struktur |
|---|---:|---:|---|
| [Matriq](https://matriqedu.vercel.app/) | 1452 / 195 | 303 / 114 | H1 belajar gratis, enam pintu masuk, soal dan pembahasan langsung |
| [Gradient](https://gradient.academy/utbk/latihan-soal/pengetahuan-kuantitatif) | 1497 / 252 | 285 / 215 | Judul latihan PK 2027, H1 nama subtes, 17 bab dan tautan latihan di aplikasi. Pengunjung diarahkan mendaftar untuk menyimpan progres |
| [Brain Academy](https://www.brainacademy.id/utbk-snbt) | 1104 / 775 | 3227 / 520 | H1 bimbel daring dan tatap muka. Pilihan kelas dan bagian strategi, latihan serta pemantauan progres melayani calon peserta bimbel |

Ketiganya memuat H1 tanpa gulir horizontal. Matriq dapat menjawab pertanyaan spesifik sebelum pendaftaran. Gunakan latihan terbuka untuk membahas satu kesalahan dan berikan langkah berikutnya yang tepat.

## Sasaran halaman

Gunakan [peta kueri](keywords.md) sebagai dasar. Beranda menampung Matriq, Matriq Edu, Matriq UTBK dan belajar UTBK gratis. Bank Soal menjadi tujuan latihan campuran 2027, materi per subtes untuk penjelasan, Bank Rumus untuk mencari rumus, Quiz Kilat untuk latihan singkat dan panduan belajar untuk jadwal pemula. Arahkan pertanyaan konjungsi ke PBM, perubahan persentase ke PK dan pemodelan skala ke PM. Gunakan fragmen #latihan untuk tautan langsung. Satu laman per jenis PTN dan jangkar provinsi mencegah halaman berulang untuk setiap kombinasi filter. Periksa nama dan pembagian subtes pada [SNPMB 2027](https://files.snpmb.id/web2027/Informasi%20SNPMB%202027.pdf#page=23).

## Evaluasi 90 hari

- Hari 0. Di Search Console pilih properti https://matriqedu.vercel.app/ lalu Performa → Hasil penelusuran → Web. Ekspor 28 hari terakhir sebelum rilis menurut kueri, halaman dan perangkat. Catat klik, tayangan, CTR dan posisi rata-rata. Pisahkan kueri dengan regex (?i)matriq dan kebalikannya. Simpan ekspor di luar Git. Catat jumlah terindeks, alasan pengecualian pada laporan Halaman dan status sitemap. Belum ada baseline Search Console yang dapat dibaca dalam sesi ini.
- Hari 7. Inspeksi beranda, materi, Bank Soal dan PTN. Bandingkan HTML terindeks, canonical pilihan Google, waktu crawl terakhir dan HTML live. Hindari permintaan indeks berulang. Uji dua contoh soal bersama tutor sebelum membagikan tautan ke forum belajar yang mengizinkan.
- Hari 14. Tinjau halaman dengan banyak tayangan dan CTR rendah. Cek apakah dua URL menjawab kueri sama. Uji satu perubahan judul per kelompok. Buat video singkat persentase dan konjungsi untuk TikTok atau Instagram yang mengarah ke pembahasan lengkap.
- Hari 30. Bandingkan dua periode 28 hari yang lengkap. Periksa p75 LCP, CLS dan INP per perangkat serta laporan Core Web Vitals jika sampel mencukupi. Ajak komunitas sekolah meninjau direktori kampus daerahnya. Minta koreksi dengan sumber institusi.
- Hari 90. Bandingkan trafik nonmerek, halaman tujuan, cakupan indeks dan rujukan dari artikel tutor atau direktori pendidikan relevan. Hitung CTR kelompok dari total klik dibagi total tayangan. Jangan mengaitkan hit registered agregat dengan kueri individual. Atribusi pendaftaran organik memerlukan pengukuran kanal yang disetujui. Publikasikan hanya dengan persetujuan pemilik.

Ketika daftar kampus diperbarui, cocokkan slug dengan identitas pada lambang. Gunakan WebP lokal maksimal 160 px untuk direktori. Jangan menambah profil khusus tanpa data prodi atau mengubah tanggal verifikasi sumber ketika hanya tampilan yang berubah.
