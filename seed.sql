-- =============================================================================
-- SEED DATA DUMMY REALISTIS — TPQ ULUL ALBAB
-- Yayasan Adrikma Ulul Albab, Cileungsi - Bogor
-- =============================================================================
-- CATATAN KEAMANAN PASSWORD:
-- Nilai password_hash di bawah memakai format placeholder scrypt.
-- Sebelum dipakai di produksi, hasilkan hash nyata dengan perintah:
--   node scripts/hash-password.mjs "PasswordKuatAnda!"
-- lalu ganti string `REPLACE_WITH_SCRYPT_HASH` di bawah.
-- =============================================================================

-- 1. Seed 4 Akun User (Admin, Guru, Kepsek, Orang Tua)
INSERT INTO users (username, password_hash, nama_lengkap, role) VALUES
  ('admin',          'REPLACE_WITH_SCRYPT_HASH', 'H. Abdul Karim',          'admin'),
  ('guru_ahmad',     'REPLACE_WITH_SCRYPT_HASH', 'Ustadz Ahmad Fauzi',      'guru'),
  ('kepsek_hidayat', 'REPLACE_WITH_SCRYPT_HASH', 'Ustadz Rahmat Hidayat',   'kepsek'),
  ('ortu_aisyah',    'REPLACE_WITH_SCRYPT_HASH', 'Bapak Hendra Wijaya',     'ortu')
ON CONFLICT (username) DO NOTHING;

-- 2. Seed Master Surah (Al-Fatihah + Juz 30: An-Naba 78 s.d. An-Nas 114)
INSERT INTO master_surah (nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz) VALUES
  (1,   'Al-Fatihah',   'الفاتحة',   7,  1),
  (78,  'An-Naba''',    'النبأ',     40, 30),
  (79,  'An-Nazi''at',  'النازعات',  46, 30),
  (80,  '''Abasa',      'عبس',       42, 30),
  (81,  'At-Takwir',    'التكوير',   29, 30),
  (82,  'Al-Infitar',   'الانفطار',  19, 30),
  (83,  'Al-Mutaffifin','المطففين',  36, 30),
  (84,  'Al-Insyiqaq',  'الانشقاق',  25, 30),
  (85,  'Al-Buruj',     'البروج',    22, 30),
  (86,  'At-Tariq',     'الطارق',    17, 30),
  (87,  'Al-A''la',     'الأعلى',    19, 30),
  (88,  'Al-Gasyiyah',  'الغاشية',   26, 30),
  (89,  'Al-Fajr',      'الفجر',     30, 30),
  (90,  'Al-Balad',     'البلد',     20, 30),
  (91,  'Asy-Syams',    'الشمس',     15, 30),
  (92,  'Al-Lail',      'الليل',     21, 30),
  (93,  'Ad-Duha',      'الضحى',     11, 30),
  (94,  'Asy-Syarh',    'الشرح',     8,  30),
  (95,  'At-Tin',       'التين',     8,  30),
  (96,  'Al-''Alaq',    'العلق',     19, 30),
  (97,  'Al-Qadr',      'القدر',     5,  30),
  (98,  'Al-Bayyinah',  'البينة',    8,  30),
  (99,  'Az-Zalzalah',  'الزلزلة',   8,  30),
  (100, 'Al-''Adiyat',  'العاديات',  11, 30),
  (101, 'Al-Qari''ah',  'القارعة',   11, 30),
  (102, 'At-Takasur',   'التكاثر',   8,  30),
  (103, 'Al-''Asr',     'العصر',     3,  30),
  (104, 'Al-Humazah',   'الهمزة',    9,  30),
  (105, 'Al-Fil',       'الفيل',     5,  30),
  (106, 'Quraisy',      'قريش',      4,  30),
  (107, 'Al-Ma''un',    'الماعون',   7,  30),
  (108, 'Al-Kausar',    'الكوثر',    3,  30),
  (109, 'Al-Kafirun',   'الكافرون',  6,  30),
  (110, 'An-Nasr',      'النصر',     3,  30),
  (111, 'Al-Lahab',     'المسد',     5,  30),
  (112, 'Al-Ikhlas',    'الإخلاص',   4,  30),
  (113, 'Al-Falaq',     'الفلق',     5,  30),
  (114, 'An-Nas',       'الناس',     6,  30)
ON CONFLICT (nomor_surah) DO NOTHING;

-- 3. Seed 6 Santri TPQ Ulul Albab
INSERT INTO santri (nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id)
VALUES
  (
    'TPQ-2025-001', 'Aisyah Putri Ramadhani', 'Iqro'' 4–6 & Tahfidz', 1.0,
    'Bapak Hendra Wijaya', '6281234567801',
    (SELECT id FROM users WHERE username = 'ortu_aisyah' LIMIT 1)
  ),
  (
    'TPQ-2025-002', 'Muhammad Rizky Pratama', 'Iqro'' 4–6 & Tahfidz', 1.5,
    'Ibu Dewi Lestari', '6281234567802',
    NULL
  ),
  (
    'TPQ-2025-003', 'Nabila Azzahra', 'Iqro'' 1–3', 1.0,
    'Bapak Dedi Kurniawan', '6281234567803',
    NULL
  ),
  (
    'TPQ-2025-004', 'Fajar Sidik Maulana', 'Iqro'' 4–6 & Tahfidz', 1.0,
    'Bapak Agus Salim', '6281234567804',
    NULL
  ),
  (
    'TPQ-2025-005', 'Siti Khadijah', 'Pra-Iqro''', 0.5,
    'Ibu Rina Marlina', '6281234567805',
    NULL
  ),
  (
    'TPQ-2025-006', 'Zaidan Al-Farizi', 'Iqro'' 1–3', 1.0,
    'Bapak Wahyu Saputra', '6281234567806',
    NULL
  )
ON CONFLICT (nis) DO NOTHING;

-- 4. Seed 12 Riwayat Setoran Ziyadah & Muraja'ah (variasi nilai Lancar & Ulang)
INSERT INTO setoran_tahfidz (
  santri_id, guru_id, surah_id, jenis_setoran, ayat_mulai, ayat_selesai,
  nilai_kelancaran, nilai_tajwid, nilai_akhir, status_lulus, catatan, tanggal_setoran
)
VALUES
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-001'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 78),
    'ziyadah', 1, 15, 92, 90, 91.00, 'lancar',
    'Makharijul huruf sangat jelas, irama tartil terjaga.',
    CURRENT_DATE - INTERVAL '1 day'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-001'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 112),
    'murajaah', 1, 4, 96, 94, 95.00, 'lancar',
    'Sangat lancar dan konsisten tanpa berhenti.',
    CURRENT_DATE - INTERVAL '4 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-001'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 93),
    'ziyadah', 1, 11, 88, 86, 87.00, 'lancar',
    'Perhatikan panjang mad asli pada ayat 3 dan 6.',
    CURRENT_DATE - INTERVAL '7 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-002'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 79),
    'ziyadah', 1, 18, 84, 82, 83.00, 'lancar',
    'Bagus, tinggal perkuat bacaan ghunnah di ayat 11.',
    CURRENT_DATE
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-002'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 78),
    'murajaah', 1, 20, 72, 68, 70.00, 'ulang',
    'Masih terbata-bata di ayat 12–16, mohon diulang di rumah bersama orang tua.',
    CURRENT_DATE - INTERVAL '3 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-003'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 105),
    'ziyadah', 1, 5, 90, 88, 89.00, 'lancar',
    'Hafalan mantap, suara lantang dan percaya diri.',
    CURRENT_DATE - INTERVAL '1 day'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-003'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 103),
    'murajaah', 1, 3, 94, 92, 93.00, 'lancar',
    'Sangat baik, tajwid qalqalah sudah tepat.',
    CURRENT_DATE - INTERVAL '5 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-004'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 80),
    'ziyadah', 1, 16, 70, 74, 72.00, 'ulang',
    'Perlu melatih transisi ayat 9–14 agar tidak tertukar.',
    CURRENT_DATE - INTERVAL '2 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-004'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 94),
    'murajaah', 1, 8, 86, 84, 85.00, 'lancar',
    'Sudah jauh lebih lancar dibanding pekan lalu.',
    CURRENT_DATE - INTERVAL '6 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-005'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 1),
    'murajaah', 1, 7, 88, 85, 86.50, 'lancar',
    'Al-Fatihah sudah sangat baik, perhatikan tasydid pada ayat 7.',
    CURRENT_DATE
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-006'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 113),
    'ziyadah', 1, 5, 80, 78, 79.00, 'lancar',
    'Makhraj huruf ain dan qaf sudah cukup baik.',
    CURRENT_DATE - INTERVAL '2 days'
  ),
  (
    (SELECT id FROM santri WHERE nis = 'TPQ-2025-006'),
    (SELECT id FROM users WHERE username = 'guru_ahmad'),
    (SELECT id FROM master_surah WHERE nomor_surah = 114),
    'ziyadah', 1, 6, 74, 66, 70.00, 'ulang',
    'Perbaiki dengung pada huruf nun bertasydid dan ulangi besok pagi.',
    CURRENT_DATE - INTERVAL '8 days'
  );
