// Examples are public editorial material, independent of private study records.
const groups = [
  ['argumen', 'Menguji argumen', '/materi-utbk/penalaran-umum', 'Uji simpulan dalam Penalaran Umum', [
    ['Premis', 'Pernyataan yang dipakai sebagai dasar penalaran.', '“Semua relawan mendapat pelatihan” dan “Nisa relawan” adalah dua premis. Simpulannya, Nisa mendapat pelatihan.'],
    ['Syarat perlu', 'Hal yang wajib terpenuhi agar sesuatu terjadi.', 'Jika semua peminjam harus punya kartu, kartu diperlukan untuk meminjam. Punya kartu saja belum menjamin buku yang dicari tersedia.'],
    ['Syarat cukup', 'Kondisi yang menjamin hasil tertentu dalam aturan yang diberikan.', 'Jika setiap peserta yang hadir mendapat sertifikat, hadir sudah cukup untuk mendapat sertifikat. Aturan itu tidak menjelaskan nasib peserta yang absen.']
  ]],
  ['bahasa', 'Memahami kalimat', '/materi-utbk/pemahaman-bacaan-dan-menulis#latihan', 'Latihan konjungsi PBM', [
    ['Makna kontekstual', 'Arti kata yang paling sesuai dengan kalimat di sekitarnya.', 'Dalam “Harga cabai merangkak naik”, kata “merangkak” menunjukkan kenaikan perlahan.'],
    ['Konjungsi', 'Kata atau ungkapan yang menghubungkan satuan bahasa.', '“Rapat ditunda karena listrik padam.” Kata “karena” mengantar sebab penundaan.'],
    ['Rujukan', 'Hubungan antara kata dan hal yang diwakilinya.', '“Pohon itu tumbang. Akarnya rapuh.” Bagian “-nya” pada “akarnya” merujuk pada pohon.']
  ]],
  ['bukti', 'Membaca bukti', '/materi-utbk/literasi-ilmu-pengetahuan', 'Nilai bukti dalam bacaan LIP', [
    ['Informasi tersurat', 'Keterangan yang tertulis langsung dalam bacaan.', '“Dari 80 pengunjung, 60 datang dengan bus.” Jumlah penumpang bus disebutkan langsung.'],
    ['Inferensi', 'Simpulan yang ditarik dari petunjuk dalam teks.', 'Dari data tadi, kita bisa menyimpulkan bahwa mayoritas pengunjung datang dengan bus. Kita belum tahu alasan mereka memilih bus.'],
    ['Sampel', 'Bagian dari populasi yang diamati dalam penelitian.', 'Survei terhadap pengunjung hari Minggu belum tentu mewakili pengunjung semua hari. Periksa siapa yang mungkin terlewat.']
  ]],
  ['angka', 'Membandingkan angka', '/bank-rumus#persentase', 'Cek rumus perubahan persentase', [
    ['Rasio', 'Perbandingan dua besaran dengan pembagian.', 'Rasio merah dan biru 2 banding 3 berarti bagian merah adalah 2 dari total 5 bagian bila hanya ada dua warna.'],
    ['Poin persentase', 'Selisih langsung antara dua nilai persentase.', 'Dari 40% ke 50% naik 10 poin persentase. Kenaikan relatifnya 10 dibagi 40, yaitu 25%.'],
    ['Median', 'Nilai tengah setelah data diurutkan. Untuk jumlah data genap, ambil rata-rata dua nilai tengah.', 'Urutkan 8, 2, 5, 7 menjadi 2, 5, 7, 8. Mediannya (5 + 7) ÷ 2 = 6.']
  ]]
]

export default {
  path: '/kamus-utbk',
  title: 'Kamus UTBK — Arti Istilah dan Contoh Soal | Matriq',
  heading: 'Kamus UTBK',
  description: 'Apa beda premis dan simpulan? Kapan memakai poin persentase? Cari arti istilah UTBK dalam contoh kalimat, data, dan soal singkat.',
  intro: 'Pilih bagian yang sedang kamu pelajari. Baca definisinya, lalu coba jelaskan contoh dengan kata-katamu sendiri.',
  html: `<nav aria-label="Bagian kamus"><p>${groups.map(([id,label]) => `<a href="#${id}">${label}</a>`).join(' · ')}</p></nav>
    ${groups.map(([id,label,href,action,terms]) => `<h2 id="${id}">${label}</h2>
      ${terms.map(([term,meaning,example]) => `<h3><dfn>${term}</dfn></h3><p>${meaning}</p><p>${example}</p>`).join('')}
      <p><a href="${href}">${action} →</a></p>`).join('')}
    <h2>Coba bedakan dua ukuran kenaikan</h2>
    <p>Persentase siswa yang membawa bekal berubah dari 25% menjadi 30%. Apakah pernyataan “naik 5%” tepat?</p>
    <details><summary>Periksa jawaban</summary><p>Selisihnya 5 poin persentase. Untuk menghitung kenaikan relatif, bagi selisih itu dengan nilai awal. Hasilnya 5 ÷ 25 × 100% = 20%. Jumlah siswa yang membawa bekal belum bisa dihitung tanpa jumlah siswa pada tiap pengamatan.</p></details>
    <p>Lanjut ke <a href="/bank-soal">latihan campuran</a> atau lihat <a href="/materi-utbk">materi tujuh subtes</a>.</p>`
}
