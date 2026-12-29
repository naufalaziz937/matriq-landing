import glossary from './glossary.mjs'

// Public worked examples are independent of the authenticated question bank.
const source = '<a href="https://files.snpmb.id/web2027/Informasi%20SNPMB%202027.pdf#page=23">Informasi SNPMB 2027, halaman 23</a>'
const reveal = (answer, label = 'Buka pembahasan') => `<details><summary>${label}</summary><p>${answer}</p></details>`
const subjects = [
  {
    name: 'Penalaran Umum', count: 30,
    intro: 'Belajar menarik kesimpulan dari aturan, mengenali pola, dan menguji hubungan antarbilangan dalam soal Penalaran Umum UTBK.',
    topic: 'Kapan kesimpulan pasti benar?',
    method: 'Ada tiga bagian dengan masing-masing 10 soal, yaitu penalaran induktif, deduktif, dan kuantitatif. Untuk induksi, cari pola yang menjelaskan semua contoh. Untuk deduksi, cari satu contoh yang bisa membantah simpulan tanpa melanggar aturan. Untuk soal kuantitatif, periksa hubungan antarangka sebelum berhitung.',
    question: 'Setiap anggota tim debat mengikuti pelatihan. Sebagian peserta pelatihan juga mengikuti lomba pidato. Apakah pasti ada anggota tim debat yang mengikuti lomba pidato?',
    answer: 'Belum tentu. Misalkan peserta pelatihan hanya Ali, Beni, dan Citra. Ali dan Beni anggota tim debat, sedangkan hanya Citra yang ikut lomba pidato. Kedua pernyataan tetap benar meskipun tim debat dan peserta lomba tidak beririsan.',
    retry: 'Ganti “sebagian peserta pelatihan” dengan “semua peserta pelatihan”. Jika Ali anggota tim debat, apa yang sekarang bisa kamu pastikan?',
    check: 'Ali pasti mengikuti pelatihan dan lomba pidato. Kini aturan kedua berlaku untuk setiap peserta pelatihan, termasuk Ali.'
  },
  {
    name: 'Pengetahuan dan Pemahaman Umum', count: 20,
    intro: 'Kenali makna kata dalam konteks dan hubungan antargagasan lewat contoh soal PPU UTBK dengan pembahasan pilihan kata.',
    topic: 'Memilih arti kata dari petunjuk di sekitarnya',
    method: 'Baca satu kalimat sebelum dan sesudah kata sasaran. Cari penjelasan, contoh, atau pertentangan yang membatasi artinya. Lalu ganti kata sasaran dengan jawabanmu dan baca kembali. Apakah maksud penulis tetap sama?',
    question: '“Sejak jalur kereta dibuka, desa itu menjadi simpul distribusi hasil panen. Barang dari empat kecamatan dikumpulkan di sana sebelum dikirim ke kota.” Apa arti “simpul” dalam kutipan ini?',
    answer: 'Simpul berarti titik pertemuan jalur distribusi. Kalimat kedua memberi petunjuk bahwa barang dari beberapa wilayah berkumpul sebelum berangkat lagi. Arti “ikatan tali” tidak menjelaskan alur pengiriman tersebut.',
    retry: 'Jika kata “simpul” diganti dengan “tujuan akhir”, bagian mana yang kehilangan kecocokan makna?',
    check: 'Frasa “sebelum dikirim ke kota” menunjukkan barang masih bergerak ke tempat lain. Desa itu hanya titik perantara.'
  },
  {
    name: 'Pemahaman Bacaan dan Menulis', count: 20,
    intro: 'Latih penyuntingan kalimat untuk PBM UTBK. Coba perbaiki kata depan, imbuhan, dan hubungan antarkalimat tanpa mengubah makna.',
    topic: 'Bedakan tempat dan tindakan',
    method: 'Untuk memeriksa penulisan di, tentukan fungsi kata sesudahnya. Kata depan di menunjukkan lokasi dan ditulis terpisah. Awalan di- yang membentuk kata kerja pasif ditulis serangkai. Ubah kalimat menjadi aktif untuk mengenali tindakan.',
    question: 'Perbaiki kalimat berikut. “Buku yang di pinjam siswa harus di kembalikan dimeja layanan.”',
    answer: '“Buku yang dipinjam siswa harus dikembalikan di meja layanan.” Siswa meminjam dan mengembalikan buku. Karena itu, dipinjam dan dikembalikan merupakan kata kerja pasif. Meja layanan adalah tempat.',
    retry: '“Ruang baca penuh. Oleh karena itu, Lala tetap masuk.” Ganti penghubungnya agar menekankan tindakan yang berlawanan dengan dugaan.',
    check: '“Ruang baca penuh. Meskipun demikian, Lala tetap masuk.” Penghubung ini menandai pertentangan. Penghubung semula justru menyatakan akibat.'
  },
  {
    name: 'Pengetahuan Kuantitatif', count: 20,
    intro: 'Pelajari perbandingan, pecahan, dan persentase pada soal Pengetahuan Kuantitatif UTBK. Cek hasil hitungan dengan cara kedua.',
    topic: 'Tentukan besaran yang menjadi dasar persentase',
    method: 'Tuliskan dulu nilai yang mewakili 100%. Jika suatu nilai berubah dua kali, dasar perubahan kedua adalah nilai setelah perubahan pertama. Gunakan faktor pengali untuk menghindari penjumlahan persentase dengan dasar yang berbeda.',
    question: 'Sebuah tas seharga Rp200.000 mendapat potongan 20%. Seminggu kemudian harga setelah diskon naik 20%. Berapa harganya sekarang?',
    answer: 'Potongan Rp40.000 menghasilkan harga Rp160.000. Kenaikan berikutnya hanya Rp32.000 sehingga hasil akhirnya Rp192.000. Cara cek cepatnya, 0,8 × 1,2 = 0,96. Harga akhir memang 96% dari harga semula.',
    retry: 'Berapa persen kenaikan dari Rp160.000 agar harga kembali menjadi Rp200.000?',
    check: 'Harga harus naik Rp40.000. Bandingkan selisih ini dengan Rp160.000. Hasilnya 40.000 ÷ 160.000 = ¼ atau 25%.'
  },
  {
    name: 'Literasi Ilmu Pengetahuan', count: 30,
    intro: 'Latih Literasi Ilmu Pengetahuan UTBK 2027 dengan membaca bukti, membandingkan data, dan memeriksa kesimpulan dalam teks saintek serta soshum.',
    topic: 'Seberapa jauh bukti mendukung kesimpulan?',
    method: 'Pada bacaan sains, tandai variabel yang dibandingkan dan kondisi yang dijaga tetap. Pada bacaan sosial, periksa siapa yang masuk sampel dan siapa yang terlewat. Gunakan data dalam bacaan sebagai batas kesimpulanmu.',
    question: 'Dalam percobaan rekaan, dua pot berisi jenis tanaman yang sama. Pot A mendapat cahaya 6 jam dan air 100 ml per hari. Pot B mendapat cahaya 3 jam dan air 50 ml per hari. Setelah sepekan, tanaman A bertambah tinggi 4 cm dan B 2 cm. Bisakah kita memastikan bahwa cahaya saja menyebabkan selisih itu?',
    answer: 'Belum bisa. Kedua pot juga menerima air dalam jumlah berbeda. Untuk menguji pengaruh lama penyinaran, samakan jumlah air dan kondisi lain, lalu gunakan beberapa tanaman pada tiap perlakuan.',
    retry: 'Dalam survei di halte, 72 dari 90 responden menyukai penambahan jadwal bus. Apakah 80% seluruh warga kota pasti menyukainya?',
    check: 'Angka 80% berlaku untuk responden di halte. Warga yang jarang menggunakan bus mungkin tidak terwakili. Periksa cara memilih sampel sebelum menarik kesimpulan tentang satu kota.'
  },
  {
    name: 'Literasi Bahasa Inggris', count: 20,
    intro: 'Coba soal Literasi Bahasa Inggris UTBK tentang rujukan kata dan gagasan utama. Temukan kalimat pendukung sebelum memilih jawaban.',
    topic: 'Lacak rujukan kata dalam paragraf',
    method: 'Saat membaca kata seperti this atau they, lihat kembali kalimat sebelumnya. Periksa apakah kata itu menunjuk benda, orang, atau keseluruhan tindakan. Ganti kata tersebut dengan dugaanmu dan periksa kembali logikanya.',
    question: '<span lang="en">The library used to close at four. In April, it extended its opening hours until seven. This allowed students who worked after school to visit in the evening.</span> Apa yang dirujuk oleh kata <span lang="en">This</span>?',
    answer: 'Kata itu merujuk pada keputusan memperpanjang jam buka sampai pukul tujuh. Petunjuknya ada pada akibat yang disebutkan, yaitu siswa kini bisa datang pada malam hari. Bulan April hanya menandai waktu perubahan.',
    retry: 'Apakah bacaan tersebut membuktikan bahwa jumlah pengunjung meningkat pada bulan April?',
    check: 'Tidak. Kata <span lang="en">allowed</span> menjelaskan kesempatan berkunjung. Untuk membuktikan kenaikan, kita perlu data kunjungan sebelum dan sesudah perubahan.'
  },
  {
    name: 'Penalaran Matematika', count: 20,
    intro: 'Ubah soal cerita Penalaran Matematika UTBK menjadi model sederhana. Bandingkan dua tarif lalu uji batas jawaban dalam konteks soal.',
    topic: 'Dari tarif ke pertidaksamaan',
    method: 'Tentukan satuan dan batas nilai variabel. Pisahkan biaya awal dari biaya yang berubah sesuai pemakaian. Setelah menyelesaikan model, cek apakah pertanyaan meminta biaya sama, lebih murah, atau paling banyak sebesar anggaran.',
    question: 'Tempat cetak A mengenakan biaya awal Rp6.000 dan Rp300 per lembar. Tempat B mengenakan Rp500 per lembar tanpa biaya awal. Mulai berapa lembar biaya di A lebih murah?',
    answer: 'Misalkan n adalah jumlah lembar. Agar A lebih murah, 6.000 + 300n &lt; 500n. Jadi 6.000 &lt; 200n dan n &gt; 30. Pada 30 lembar keduanya Rp15.000. Pada 31 lembar A Rp15.300 dan B Rp15.500. Jawabannya 31 lembar.',
    retry: 'Jika anggaranmu Rp18.000, berapa lembar paling banyak yang bisa dicetak di A?',
    check: 'Setelah membayar biaya awal, tersisa Rp12.000. Dengan biaya Rp300 per lembar kamu dapat mencetak 40 lembar. Satu lembar lagi membuat total menjadi Rp18.300.'
  }
]
const pathFor = subject => '/materi-utbk/' + subject.name.toLowerCase().replaceAll(' ', '-')
const cards = list => `<div class="grid">${list.map(s => `<a class="card" href="${pathFor(s)}"><strong>${s.name}</strong><p>${s.count} soal · ${s.topic}</p></a>`).join('')}</div>`
// Each extension teaches a second skill, with its own correction and next reading.
const practice = {
  'Penalaran Umum': ['Pola bilangan', 'Selisih banyak kursi pada empat baris adalah 3, 5, dan 7. Baris keempat berisi 28 kursi. Jika selisih terus bertambah dua, berapa isi baris kelima?', 'Selisih berikutnya 9, jadi ada 28 + 9 = 37 kursi. Cek mundur dengan mengurangi 9 dari 37.', 'Angka 9 menyatakan tambahan kursi. Jangan membacanya sebagai jumlah kursi satu baris.', 'Pengetahuan Kuantitatif'],
  'Pengetahuan dan Pemahaman Umum': ['Makna kata dalam konteks', '“Taman itu menjadi paru-paru kota.” Apa yang ingin ditekankan penulis?', 'Penulis menekankan fungsi taman dalam menjaga kualitas udara. Coba ganti frasa itu dengan “ruang hijau yang membantu menjaga udara kota” dan baca ulang kalimatnya.', 'Arti pertama dalam kamus belum tentu cocok untuk ungkapan kiasan.', 'Pemahaman Bacaan dan Menulis'],
  'Pemahaman Bacaan dan Menulis': ['Latihan konjungsi', 'Lengkapi dua kalimat ini. “Jembatan itu sedang diperbaiki. …, bus mengambil jalan memutar.” Pilih “Namun” atau “Oleh karena itu”.', 'Pilih “Oleh karena itu”. Perbaikan jembatan menjadi sebab dan perubahan rute menjadi akibat. Tanda koma mengikuti penghubung antarkalimat.', '“Namun” menyatakan pertentangan. Periksa hubungan kedua gagasan sebelum melihat tanda baca.', 'Pengetahuan dan Pemahaman Umum'],
  'Pengetahuan Kuantitatif': ['Pecahan dan persentase', 'Tiga dari delapan petak kebun ditanami cabai. Jika tiap petak sama luas, berapa persen luas kebun yang ditanami cabai?', 'Bagian cabai adalah 3/8. Satu petak setara 12,5% sehingga tiga petak setara 37,5%. Cek dengan mengalikan 0,375 dan 8.', 'Membagi 3 dengan 5 membandingkan cabai dengan petak lain. Yang ditanyakan adalah bagian dari seluruh kebun.', 'Penalaran Matematika'],
  'Literasi Ilmu Pengetahuan': ['Membaca hasil percobaan', 'Dua kelompok bibit tumbuh rata-rata 4 cm dan 6 cm dalam seminggu. Kelompok kedua mendapat lebih banyak air sekaligus cahaya. Bisakah selisih itu dikaitkan hanya dengan air?', 'Belum. Selisih 2 cm teramati, tetapi cahaya juga berbeda. Untuk menguji pengaruh air, samakan pencahayaan dan kondisi lain, lalu bedakan jumlah air.', 'Bedakan hasil pengamatan dari penjelasan sebabnya. Tandai semua faktor yang berubah.', 'Penalaran Umum'],
  'Literasi Bahasa Inggris': ['Inference dari bukti teks', '“The hall was nearly empty at six. By seven, visitors were standing along the back wall because every seat was taken.” Apakah jumlah pengunjung bertambah?', 'Ya. Bandingkan “nearly empty” dengan “every seat was taken”. Adanya pengunjung yang berdiri memperkuat simpulan itu.', 'Teks tidak menyebut kapasitas aula. Jangan menyimpulkan jumlah pasti pengunjung.', 'Literasi Ilmu Pengetahuan'],
  'Penalaran Matematika': ['Rasio dan skala', 'Pada denah berskala 1 : 200, panjang dan lebar taman adalah 4 cm dan 3 cm. Berapa luas taman sebenarnya?', 'Panjang sebenarnya 800 cm atau 8 m, lebarnya 600 cm atau 6 m. Luasnya 48 m². Cara lain, kalikan 12 cm² dengan 200² lalu bagi 10.000 untuk mengubah cm² ke m².', 'Faktor skala berlaku pada kedua sisi. Mengalikan luas dengan 200 sekali saja akan menghasilkan luas yang terlalu kecil.', 'Pengetahuan Kuantitatif']
}

function extension(subject) {
  const [topic, task, answer, trap, next] = practice[subject.name]
  const related = subjects.find(s => s.name === next)
  const formulas = [subject.name, next].includes('Pengetahuan Kuantitatif')
  return `<h2 id="latihan">${topic}</h2><p>${task}</p>${reveal(answer)}
    <h3>Kesalahan yang sering terjadi</h3><p>${trap}</p>
    <p>Lanjut ke <a href="${pathFor(related)}">${related.name}</a>${formulas ? ' · <a href="/bank-rumus">Rumus PK dan PM</a>' : ''} · <a href="/quiz-kilat">Coba Quiz Kilat</a></p>`
}
const materials = subjects.map(s => ({
  lastmod:'2026-12-29',
  path: pathFor(s), title: `${s.name} UTBK 2027 | Matriq`, description: s.intro, heading: s.name, intro: s.intro,
  html: `<h2>${s.topic}</h2><p>${s.method}</p><h2>Contoh soal</h2><p>${s.question}</p>${reveal(s.answer)}
    <h2>Coba sendiri</h2><p>${s.retry}</p>${reveal(s.check, 'Periksa jawabanmu')}
    ${extension(s)}
    <p>Subtes ini mencakup ${s.count} soal menurut ${source}. Contoh di sini merupakan latihan buatan Matriq.</p>
    <p><a href="/materi-utbk">Semua subtes</a> · <a href="/bank-soal">Latihan campuran</a> · <a href="/panduan-belajar">Susun jadwal belajar</a></p>`
}))

export default [
  glossary,
  {
    path: '/materi-utbk', title: 'Materi UTBK 2027 dan 7 Subtes SNBT | Matriq',
    description: 'Pelajari empat subtes TPS dan tiga subtes Tes Literasi UTBK 2027. Pilih topik, coba soal, lalu periksa langkah penyelesaiannya.',
    heading: 'Materi UTBK-SNBT 2027', intro: 'Mulai dari satu subtes yang paling sering membuatmu ragu. Setiap materi dilengkapi contoh dan satu latihan lanjutan yang bisa kamu kerjakan tanpa akun.',
    html: `<p>Menemukan istilah yang belum familier? Cari artinya di <a href="/kamus-utbk">Kamus UTBK</a>.</p><h2>Tes Potensi Skolastik</h2><p>Pilih latihan TPS untuk menilai argumen, memahami kosakata, menyunting kalimat, atau membandingkan bilangan.</p>${cards(subjects.slice(0, 4))}
      <h2>Tes Literasi</h2><p>Temukan bukti dalam bacaan dan gunakan informasi untuk menjawab persoalan sehari-hari.</p>${cards(subjects.slice(4))}
      <h2>Apa yang berubah pada 2027?</h2><p>Pada <a href="https://files.snpmb.id/web2026/Paparan%20Informasi%20SNPMB%202026%20untuk%20Peluncuran.pdf#page=17">paparan SNPMB 2026</a>, peserta mengenal Literasi dalam Bahasa Indonesia. Paparan ${source} menggunakan nama Literasi Ilmu Pengetahuan. Totalnya 160 soal dalam 195 menit untuk seluruh tes.</p>
      <p><a href="/panduan-belajar">Rencana latihan satu minggu</a> · <a href="/bank-rumus">Kumpulan rumus</a> · <a href="/faq-utbk">Pertanyaan seputar UTBK</a></p>`
  },
  ...materials,
  {
    path: '/panduan-belajar', title: 'Belajar UTBK 2027 dari Nol dalam 7 Hari | Matriq',
    description: 'Susun jadwal belajar UTBK 2027 dengan sesi 30 menit, catatan kesalahan, latihan campuran, dan evaluasi mingguan yang bisa kamu ulang.',
    heading: 'Panduan belajar UTBK selama satu minggu', intro: 'Siapkan setengah jam sehari dan satu lembar catatan. Target minggu pertama adalah mengetahui langkah mana yang perlu kamu perbaiki.',
    html: `<h2>Hari 1 dan 2 · Petakan kesulitan</h2><p>Kerjakan contoh di <a href="/materi-utbk">empat subtes TPS</a> pada hari pertama dan tiga subtes literasi pada hari kedua. Tandai jawaban yang kamu tebak, meskipun ternyata benar.</p>
    <h2>Hari 3 sampai 5 · Ulangi bagian tersulit</h2><ul><li>5 menit untuk mengingat strategi kemarin tanpa melihat catatan.</li><li>15 menit untuk mencoba soal baru dari satu topik.</li><li>10 menit untuk membandingkan prosesmu dengan pembahasan.</li></ul>
    <h2>Hari 6 · Campur topik</h2><p>Ambil tiga latihan dari <a href="/bank-soal">bank soal</a>. Catat waktu setiap butir. Jika satu soal menghabiskan separuh sesi, tandai langkah yang membuatmu berhenti.</p>
    <h2>Hari 7 · Periksa kemajuan</h2><p>Kerjakan ulang soal yang sempat kamu tebak. Tulis satu perubahan spesifik. Misalnya, “Saat menghitung diskon bertingkat, aku menuliskan harga baru sebelum menghitung diskon kedua.” Minggu depan, uji cara itu dengan angka yang berbeda.</p>
    <p>Waktu belajar hari ini terbatas? Coba <a href="/quiz-kilat">Quiz Kilat</a>.</p>`
  },
  {
    path: '/bank-rumus', title: 'Bank Rumus UTBK untuk PK dan PM | Matriq',
    description: 'Kumpulan rumus UTBK dengan contoh hitung dan batas pemakaian. Pelajari perubahan persen, rata-rata gabungan, peluang, dan kecepatan.',
    heading: 'Bank rumus UTBK', intro: 'Pilih rumus berdasarkan apa yang ditanyakan. Periksa satuan dan syaratnya sebelum memasukkan angka.',
    html: `<h2 id="persentase">Perubahan persentase</h2><p><a href="/materi-utbk/pengetahuan-kuantitatif#latihan">Ubah pecahan menjadi persen</a> atau <a href="/materi-utbk/penalaran-matematika#latihan">coba soal skala dan luas</a>.</p><p><strong>(nilai akhir − nilai awal) ÷ nilai awal × 100%</strong></p><p>Untuk harga awal yang positif, kenaikan dari Rp40.000 menjadi Rp50.000 setara dengan 10.000 ÷ 40.000 × 100% = 25%. Jika harga awal nol, rumus ini tidak berlaku.</p>
    <p><a href="/kamus-utbk#angka">Bedakan persen dan poin persentase</a>.</p><h2>Rata-rata gabungan</h2><p><strong>Jumlah seluruh nilai ÷ jumlah seluruh peserta</strong></p><p>Tiga peserta rata-rata 80 dan dua peserta lain rata-rata 70. Rata-rata gabungan adalah (3 × 80 + 2 × 70) ÷ 5 = 76. Rata-rata sederhana dari 80 dan 70 mengabaikan ukuran kelompok.</p>
    <h2>Peluang satu kejadian</h2><p><strong>Banyak hasil yang memenuhi syarat ÷ banyak semua hasil</strong></p><p>Gunakan saat setiap hasil sama mungkin. Jika satu kelereng diambil secara acak dari tiga merah dan lima biru, peluang merah adalah 3/8.</p>
    <h2>Kelajuan rata-rata</h2><p><strong>Jarak total ÷ waktu total</strong></p><p>Sepeda menempuh 12 km dalam 45 menit. Ubah 45 menit menjadi 0,75 jam. Kelajuan rata-ratanya 12 ÷ 0,75 = 16 km/jam.</p>
    <p><a href="/materi-utbk/pengetahuan-kuantitatif">Latihan persentase</a> · <a href="/materi-utbk/penalaran-matematika">Latihan pemodelan biaya</a></p>`
  },
  {
    path: '/bank-soal', title: 'Bank Soal UTBK 2027 dan Pembahasan Gratis | Matriq',
    description: 'Coba latihan soal SNBT gratis untuk logika, penyuntingan kalimat, dan matematika. Buka pembahasan setelah menjawab lalu pilih materi lanjutan.',
    heading: 'Latihan soal UTBK 2027', intro: 'Kerjakan tiga contoh orisinal Matriq ini di kertas. Tulis alasanmu sebelum membuka pembahasan agar kamu bisa membedakan jawaban yang dipahami dari tebakan.',
    html: `<p>Pilih topik untuk berlatih lebih jauh. <a href="/materi-utbk/penalaran-umum">Simpulan logis</a> · <a href="/materi-utbk/pemahaman-bacaan-dan-menulis#latihan">Konjungsi</a> · <a href="/materi-utbk/literasi-bahasa-inggris#latihan">Inferensi bahasa Inggris</a></p><h2>1. Menilai simpulan</h2><p>Hanya peserta yang membawa kartu yang boleh masuk. Nia membawa kartu. Apakah Nia pasti boleh masuk?</p>
    ${reveal('Belum tentu. Membawa kartu merupakan syarat yang harus dipenuhi. Aturan tidak mengatakan bahwa itu satu-satunya syarat. Pelajari <a href="/materi-utbk/penalaran-umum">cara menguji simpulan</a>.')}
    <h2>2. Menyunting kalimat</h2><p>Perbaiki kalimat “Para peserta-peserta diminta untuk segera berkumpul di aula” dengan menghilangkan penanda jamak yang berulang.</p>
    ${reveal('“Para peserta diminta untuk segera berkumpul di aula.” Kata para sudah menyatakan jamak. Kamu juga bisa menghapus para dan mempertahankan peserta-peserta. Coba <a href="/materi-utbk/pemahaman-bacaan-dan-menulis">latihan penyuntingan</a> berikutnya.')}
    <h2>3. Menghitung kebutuhan bahan</h2><p>Setiap 6 kursi membutuhkan 1,5 meter kain. Jika kain dijual per meter utuh, berapa meter paling sedikit yang harus dibeli untuk 17 kursi dengan ukuran sama?</p>
    ${reveal('Satu kursi memerlukan 0,25 meter. Untuk 17 kursi diperlukan 4,25 meter, sehingga kamu perlu membeli 5 meter. Berlatihlah <a href="/materi-utbk/penalaran-matematika">menguji batas jawaban</a>.')}
    <p><a class="btn" href="/register">Daftar untuk menyimpan hasil latihan</a></p>`
  },
  {
    path: '/quiz-kilat',
    schema: {'@type':'Quiz',name:'Quiz Kilat UTBK',hasPart:[{'@type':'Question',name:'Berapa harga satu buku?',text:'Dua buku dan satu pena berharga Rp17.000. Satu buku dan satu pena berharga Rp10.000. Berapa harga satu buku?',acceptedAnswer:{'@type':'Answer',text:'Rp7.000'}}]},
    title: 'Quiz Kilat UTBK Online Gratis | Matriq',
    description: 'Coba kuis UTBK singkat tanpa login. Pilih jawaban, cek alasan tiap pilihan, lalu jelajahi kuis harian dan mode kejar waktu di Matriq.',
    heading: 'Quiz Kilat UTBK', intro: 'Coba satu soal dulu. Buka pilihan yang menurutmu tepat untuk melihat alasannya, lalu bandingkan dengan pilihan lain.',
    html: `<h2>Berapa harga satu buku?</h2><p>Dua buku dan satu pena berharga Rp17.000. Satu buku dan satu pena berharga Rp10.000. Semua buku memiliki harga yang sama, begitu juga semua pena.</p>
    ${reveal('Itu harga satu pena. Coba bandingkan dua paket dan cari barang yang jumlahnya berubah.', 'A. Rp3.000')}
    ${reveal('Tepat! Paket pertama berisi satu buku lebih banyak. Selisih Rp17.000 − Rp10.000 = Rp7.000 adalah harga sebuah buku. Harga pena Rp3.000 cocok untuk kedua paket.', 'B. Rp7.000')}
    ${reveal('Membagi Rp17.000 dengan dua ikut membagi harga pena. Kurangi dulu biaya barang yang sama pada kedua paket.', 'C. Rp8.500')}
    <h2>Pilih cara bermain</h2><p>Setelah masuk, pilih Kuis harian untuk satu tantangan per hari atau Kejar waktu untuk melatih kecepatan. Pada mode Kejar waktu, penghitung tetap berjalan saat halaman ditutup.</p>
    <p><a class="btn" href="/login">Masuk ke Matriq</a> · <a href="/bank-soal">Coba latihan tanpa akun</a></p>`
  },
  {
    path: '/faq-utbk', title: 'FAQ UTBK-SNBT 2027 dan Cara Belajar di Matriq',
    description: 'Cari tahu perbedaan UTBK dan SNBT, materi yang diuji, cara berlatih tanpa akun, serta cara mencari informasi kampus melalui Matriq.',
    heading: 'Pertanyaan seputar UTBK dan Matriq', intro: 'Gunakan panduan ini untuk memilih langkah belajar dan menemukan informasi resmi tentang seleksi.',
    html: `<h2>Tentang ujian</h2>
    ${reveal('Mulai dari <a href="/kamus-utbk#argumen">arti premis dan syarat perlu</a>, lalu uji simpulan di <a href="/materi-utbk/penalaran-umum">Penalaran Umum</a>.', 'Bagaimana cara membaca istilah dalam soal penalaran?')}
    ${reveal('UTBK adalah ujian tulis berbasis komputer. SNBT adalah jalur seleksi nasional berdasarkan tes yang menggunakan hasil ujian tersebut. Untuk ketentuan pendaftaran, buka <a href="https://snpmb.id/utbk-snbt">portal SNPMB</a>.', 'Apa bedanya UTBK dan SNBT?')}
    ${reveal(`Menurut ${source}, ada 90 soal TPS dan 70 soal Tes Literasi. Lihat <a href="/materi-utbk">rincian ketujuh subtes</a> untuk menentukan urutan belajarmu.`, 'Berapa jumlah soal UTBK 2027?')}
    <h2>Belajar di Matriq</h2>
    ${reveal('Ya. Buka <a href="/bank-soal">contoh soal</a>, <a href="/bank-rumus">bank rumus</a>, atau <a href="/quiz-kilat">contoh Quiz Kilat</a> secara gratis. Masuk ke akun untuk menyimpan progres latihan di aplikasi.', 'Bisakah saya mencoba soal tanpa mendaftar?')}
    ${reveal('Tidak. Contoh latihan Matriq membantu menemukan topik yang perlu diulang. Gunakan hasilnya untuk <a href="/panduan-belajar">menata jadwal belajar</a>.', 'Apakah hasil latihan merupakan nilai resmi UTBK?')}
    ${reveal('Buka <a href="/ptn">daftar PTN</a>, pilih kampus yang ingin kamu pelajari, lalu cek kembali persyaratan di sumber resmi kampus atau jalur seleksi terkait.', 'Bagaimana cara mencari kampus tujuan?')}`
  }
]
