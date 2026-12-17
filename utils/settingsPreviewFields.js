export const sections = [
  {
    "id": "general",
    "label": "Umum & Branding",
    "icon": "Settings",
    "fields": [
      {
        "key": "name",
        "label": "Nama aplikasi",
        "value": "MatrIQ",
        "help": "Identitas publik.",
        "type": "text",
        "setting": "general.app_name"
      },
      {
        "key": "tagline",
        "label": "Deskripsi",
        "value": "UTBK Progress & Study Tracker",
        "help": "Deskripsi singkat platform.",
        "type": "text",
        "setting": "general.app_tagline"
      },
      {
        "help": "Logo aplikasi.",
        "key": "logo",
        "type": "upload",
        "value": "",
        "setting": "general.app_logo",
        "label": "Logo aplikasi"
      },
      {
        "help": "Ikon tab browser.",
        "key": "favicon",
        "type": "upload",
        "value": "",
        "setting": "general.app_favicon",
        "label": "Favicon"
      },
      {
        "key": "banner", "label": "Banner halaman login", "help": "Banner di halaman login.",
        "type": "upload", "value": "", "setting": "general.app_banner"
      }
    ]
  },
  {
    "id": "support",
    "label": "Customer Service",
    "icon": "Headphones",
    "fields": [
      {
        "key": "enabled",
        "label": "Tampilkan bantuan",
        "value": true,
        "help": "Tombol bantuan dan panel kontak.",
        "type": "boolean",
        "setting": "general.support_enabled"
      },
      {
        "key": "name",
        "label": "Nama layanan",
        "value": "Bantuan MatrIQ",
        "help": "Judul panel bantuan.",
        "type": "text",
        "setting": "general.support_name"
      },
      {
        "key": "whatsapp",
        "label": "WhatsApp",
        "value": "",
        "help": "Nomor internasional.",
        "type": "tel",
        "setting": "general.support_whatsapp"
      },
      {
        "key": "email",
        "label": "Email",
        "value": "",
        "help": "Alamat layanan resmi.",
        "type": "email",
        "setting": "general.support_email"
      },
      {
        "key": "help",
        "label": "URL pusat bantuan",
        "value": "",
        "help": "Panduan HTTPS.",
        "type": "url",
        "setting": "general.support_help"
      },
      {
        "key": "days",
        "label": "Hari operasional",
        "value": "Senin–Jumat",
        "help": "Hari sesuai jadwal WIB.",
        "type": "select",
        "options": [
          "Senin–Jumat",
          "Senin–Sabtu",
          "Setiap hari"
        ],
        "setting": "general.support_days"
      },
      {
        "key": "opens",
        "label": "Buka",
        "value": "09:00",
        "help": "Jam WIB.",
        "type": "time",
        "setting": "general.support_opens"
      },
      {
        "key": "closes",
        "label": "Tutup",
        "value": "17:00",
        "help": "Jam WIB.",
        "type": "time",
        "setting": "general.support_closes"
      },
      {
        "key": "welcome",
        "label": "Pesan sambutan",
        "value": "Ada yang bisa kami bantu?",
        "help": "Pesan pada jam layanan.",
        "type": "text",
        "setting": "general.support_welcome"
      },
      {
        "key": "offline",
        "label": "Pesan di luar jam layanan",
        "value": "Kami akan membalas pada jam operasional.",
        "help": "Pesan setelah layanan tutup.",
        "type": "text",
        "setting": "general.support_offline"
      },
      {
        "key": "message",
        "label": "Pesan WhatsApp",
        "value": "Halo, saya membutuhkan bantuan MatrIQ.",
        "help": "Teks awal pesan.",
        "type": "text",
        "setting": "general.support_message"
      },
      {
        "key": "surface",
        "label": "Lokasi bantuan",
        "value": "Siswa dan Tutor",
        "help": "Lokasi yang diusulkan.",
        "type": "select",
        "options": [
          "Siswa dan Tutor",
          "Siswa",
          "Tutor",
          "Login dan maintenance"
        ],
        "setting": "general.support_surface"
      },
      {
        "help": "Username atau URL Instagram resmi.",
        "key": "instagram",
        "type": "text",
        "value": "",
        "setting": "general.support_instagram",
        "label": "Instagram"
      }
    ]
  },
  {
    "id": "academic",
    "label": "UTBK & Akademik",
    "icon": "CalendarDays",
    "fields": [
      {
        "key": "enabled",
        "label": "Countdown UTBK",
        "value": true,
        "help": "Kartu pada Dashboard Siswa dan Study Plan.",
        "type": "boolean",
        "setting": "general.snbt_countdown"
      },
      {
        "key": "year",
        "label": "Tahun UTBK",
        "value": 2027,
        "help": "Tahun akademik aktif.",
        "type": "number",
        "setting": "general.active_snbt_year"
      },
      {
        "key": "period",
        "label": "Periode",
        "value": "UTBK–SNBT",
        "help": "Nama periode pada kartu.",
        "type": "text",
        "setting": "general.snbt_period"
      },
      {
        "key": "registrationStart",
        "label": "Pendaftaran dibuka",
        "value": "",
        "help": "Isi sesuai jadwal resmi dalam WIB.",
        "type": "date",
        "setting": "general.snbt_registration_start"
      },
      {
        "key": "registrationEnd",
        "label": "Pendaftaran ditutup",
        "value": "",
        "help": "Isi sesuai jadwal resmi dalam WIB.",
        "type": "date",
        "setting": "general.snbt_registration_end"
      },
      {
        "key": "exam",
        "label": "Ujian dimulai",
        "value": "",
        "help": "Isi sesuai jadwal resmi dalam WIB.",
        "type": "date",
        "setting": "general.snbt_exam_date"
      },
      {
        "key": "end",
        "label": "Ujian selesai",
        "value": "",
        "help": "Isi sesuai jadwal resmi dalam WIB.",
        "type": "date",
        "setting": "general.snbt_end"
      },
      {
        "key": "result",
        "label": "Pengumuman hasil",
        "value": "",
        "help": "Isi sesuai jadwal resmi dalam WIB.",
        "type": "date",
        "setting": "general.snbt_result"
      },
      {
        "key": "target",
        "label": "Target soal harian",
        "value": 50,
        "help": "Default untuk target baru.",
        "type": "number",
        "setting": "learning.default_daily_question_target"
      },
      {
        "key": "before",
        "label": "Pesan motivasi",
        "value": "Siapkan langkah belajarmu.",
        "help": "Pesan sebelum ujian.",
        "type": "text",
        "setting": "general.snbt_before"
      },
      {
        "key": "after",
        "label": "Pesan setelah ujian",
        "value": "Periode UTBK telah berakhir.",
        "help": "Pesan setelah ujian.",
        "type": "text",
        "setting": "general.snbt_after"
      }
    ]
  },
  {
    "id": "maintenance",
    "label": "Maintenance",
    "icon": "Wrench",
    "fields": [
      {
        "key": "enabled",
        "label": "Aktifkan maintenance",
        "value": false,
        "help": "Setelah disimpan, akses dibatasi sesuai jadwal dan role.",
        "type": "boolean",
        "setting": "system.maintenance_mode"
      },
      {
        "key": "mode",
        "label": "Waktu mulai",
        "value": "Terjadwal",
        "help": "Tentukan apakah berlaku langsung atau mulai sesuai jadwal.",
        "type": "select",
        "options": [
          "Terjadwal",
          "Langsung"
        ],
        "setting": "system.maintenance_schedule"
      },
      {
        "key": "start",
        "label": "Mulai",
        "value": "",
        "help": "Waktu WIB.",
        "type": "datetime-local",
        "setting": "system.maintenance_start"
      },
      {
        "key": "end",
        "label": "Estimasi selesai",
        "value": "",
        "help": "Waktu WIB.",
        "type": "datetime-local",
        "setting": "system.maintenance_end"
      },
      {
        "key": "title",
        "label": "Judul",
        "value": "MatrIQ sedang dirawat",
        "help": "Judul halaman maintenance.",
        "type": "text",
        "setting": "system.maintenance_title"
      },
      {
        "key": "message",
        "label": "Pesan",
        "value": "Kami sedang menyiapkan perbaikan.",
        "help": "Informasi bagi pengguna.",
        "type": "textarea",
        "setting": "system.maintenance_message"
      },
      {
        "key": "audience",
        "label": "Role terdampak",
        "value": "Siswa dan Tutor",
        "help": "Admin selalu memiliki akses.",
        "type": "select",
        "options": [
          "Siswa dan Tutor",
          "Siswa",
          "Tutor"
        ],
        "setting": "system.maintenance_audience"
      },
      {
        "key": "countdown",
        "label": "Tampilkan estimasi",
        "value": true,
        "help": "Tampilkan estimasi dan sisa waktu.",
        "type": "boolean",
        "setting": "system.maintenance_countdown"
      },
      {
        "key": "support",
        "label": "Tampilkan bantuan",
        "value": true,
        "help": "Gunakan kontak Customer Service.",
        "type": "boolean",
        "setting": "system.maintenance_support"
      }
    ]
  },
  {
    "id": "announcement",
    "label": "Pengumuman",
    "icon": "Megaphone",
    "fields": [
      {
        "key": "enabled",
        "label": "Publikasikan pengumuman",
        "value": false,
        "help": "Setelah disimpan, pengumuman tampil sesuai jadwal dan target role.",
        "type": "boolean",
        "setting": "system.announcement_enabled"
      },
      {
        "key": "title",
        "label": "Judul",
        "value": "Informasi MatrIQ",
        "help": "Judul singkat.",
        "type": "text",
        "setting": "system.announcement_title"
      },
      {
        "key": "message",
        "label": "Isi",
        "value": "",
        "help": "Informasi untuk audiens.",
        "type": "textarea",
        "setting": "system.announcement_message"
      },
      {
        "key": "kind",
        "label": "Tipe",
        "value": "Informasi",
        "help": "Aksen pengumuman.",
        "type": "select",
        "options": [
          "Informasi",
          "Penting",
          "Peringatan",
          "Maintenance",
          "Acara",
          "Akademik",
          "Pembaruan fitur"
        ],
        "setting": "system.announcement_kind"
      },
      {
        "key": "audience",
        "label": "Target role",
        "value": "Siswa dan Tutor",
        "help": "Pilih audiens.",
        "type": "select",
        "options": [
          "Siswa dan Tutor",
          "Siswa",
          "Tutor",
          "Admin"
        ],
        "setting": "system.announcement_audience"
      },
      {
        "key": "placement",
        "label": "Tampilan",
        "value": "Banner dashboard",
        "help": "Lokasi penyampaian.",
        "type": "select",
        "options": [
          "Banner dashboard",
          "Bar atas",
          "Modal"
        ],
        "setting": "system.announcement_placement"
      },
      {
        "key": "start",
        "label": "Mulai",
        "value": "",
        "help": "Jadwal WIB.",
        "type": "datetime-local",
        "setting": "system.announcement_start"
      },
      {
        "key": "end",
        "label": "Berakhir",
        "value": "",
        "help": "Jadwal WIB.",
        "type": "datetime-local",
        "setting": "system.announcement_end"
      },
      {
        "key": "cta",
        "label": "Teks tombol",
        "value": "",
        "help": "Ajakan bertindak.",
        "type": "text",
        "setting": "system.announcement_cta"
      },
      {
        "key": "url",
        "label": "URL tujuan",
        "value": "",
        "help": "Gunakan HTTPS.",
        "type": "url",
        "setting": "system.announcement_url"
      },
      {
        "key": "dismiss",
        "label": "Dapat ditutup",
        "value": true,
        "help": "Tampilkan aksi tutup.",
        "type": "boolean",
        "setting": "system.announcement_dismiss"
      },
      {
        "label": "Prioritas",
        "setting": "system.announcement_priority",
        "value": 0,
        "key": "priority",
        "help": "0–100. Pengumuman dengan prioritas lebih tinggi ditampilkan lebih dulu.",
        "type": "number"
      }
    ]
  },
  {
    "id": "features",
    "label": "Fitur & Akun",
    "icon": "SlidersHorizontal",
    "fields": [
      {
        "key": "practice",
        "label": "Practice",
        "value": true,
        "help": "Siswa · bergantung pada bank soal dan sesi.",
        "type": "boolean",
        "setting": "users.practice_enabled"
      },
      {
        "key": "registration",
        "label": "Registrasi publik",
        "value": true,
        "help": "Pengunjung · mengontrol pembuatan akun.",
        "type": "boolean",
        "setting": "users.registration_enabled"
      },
      {
        "key": "terms",
        "label": "URL syarat layanan",
        "value": "",
        "help": "Tautan HTTPS untuk registrasi.",
        "type": "url",
        "setting": "general.registration_terms"
      },
      {
        "key": "privacy",
        "label": "URL kebijakan privasi",
        "value": "",
        "help": "Tautan HTTPS untuk registrasi.",
        "type": "url",
        "setting": "general.registration_privacy"
      },
      {
        "help": "Menentukan akses Siswa. Data yang tersimpan tetap tersedia saat fitur diaktifkan kembali.",
        "key": "roadmap",
        "type": "boolean",
        "value": true,
        "label": "Roadmap",
        "setting": "users.roadmap_enabled"
      },
      {
        "help": "Menentukan akses Siswa. Data yang tersimpan tetap tersedia saat fitur diaktifkan kembali.",
        "key": "study",
        "type": "boolean",
        "value": true,
        "label": "Study Plan",
        "setting": "users.study_plan_enabled"
      },
      {
        "help": "Menentukan akses Siswa. Data yang tersimpan tetap tersedia saat fitur diaktifkan kembali.",
        "key": "recap",
        "type": "boolean",
        "value": true,
        "label": "Rekap Tryout Siswa",
        "setting": "users.tryout_recap_enabled"
      },
      {
        "help": "Menentukan akses Siswa. Data yang tersimpan tetap tersedia saat fitur diaktifkan kembali.",
        "key": "achievements",
        "type": "boolean",
        "value": true,
        "label": "Achievement",
        "setting": "users.achievements_enabled"
      },
      {
        "key": "profile",
        "label": "Perubahan profil",
        "value": true,
        "type": "boolean",
        "help": "Izinkan perubahan informasi dan foto profil. Kata sandi dan target belajar tetap dikelola terpisah.",
        "setting": "users.profile_edit_enabled"
      }
    ]
  }
];
