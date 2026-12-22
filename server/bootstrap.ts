import { isDatabaseConfigured, sql } from '../lib/db.js';
import { hashPassword } from './auth.ts';
import type { SafeUser, UserRole } from './types.ts';

const MASTER_SURAH_SEED: Array<[number, string, string, number, number]> = [
  [1, 'Al-Fatihah', 'الفاتحة', 7, 1],
  [78, "An-Naba'", 'النبأ', 40, 30],
  [79, "An-Nazi'at", 'النازعات', 46, 30],
  [80, "'Abasa", 'عبس', 42, 30],
  [81, 'At-Takwir', 'التكوير', 29, 30],
  [82, 'Al-Infitar', 'الانفطار', 19, 30],
  [83, 'Al-Mutaffifin', 'المطففين', 36, 30],
  [84, 'Al-Insyiqaq', 'الانشقاق', 25, 30],
  [85, 'Al-Buruj', 'البروج', 22, 30],
  [86, 'At-Tariq', 'الطارق', 17, 30],
  [87, "Al-A'la", 'الأعلى', 19, 30],
  [88, 'Al-Gasyiyah', 'الغاشية', 26, 30],
  [89, 'Al-Fajr', 'الفجر', 30, 30],
  [90, 'Al-Balad', 'البلد', 20, 30],
  [91, 'Asy-Syams', 'الشمس', 15, 30],
  [92, 'Al-Lail', 'الليل', 21, 30],
  [93, 'Ad-Duha', 'الضحى', 11, 30],
  [94, 'Asy-Syarh', 'الشرح', 8, 30],
  [95, 'At-Tin', 'التين', 8, 30],
  [96, "Al-'Alaq", 'العلق', 19, 30],
  [97, 'Al-Qadr', 'القدر', 5, 30],
  [98, 'Al-Bayyinah', 'البينة', 8, 30],
  [99, 'Az-Zalzalah', 'الزلزلة', 8, 30],
  [100, "Al-'Adiyat", 'العاديات', 11, 30],
  [101, "Al-Qari'ah", 'القارعة', 11, 30],
  [102, 'At-Takasur', 'التكاثر', 8, 30],
  [103, "Al-'Asr", 'العصر', 3, 30],
  [104, 'Al-Humazah', 'الهمزة', 9, 30],
  [105, 'Al-Fil', 'الفيل', 5, 30],
  [106, 'Quraisy', 'قريش', 4, 30],
  [107, "Al-Ma'un", 'الماعون', 7, 30],
  [108, 'Al-Kausar', 'الكوثر', 3, 30],
  [109, 'Al-Kafirun', 'الكافرون', 6, 30],
  [110, 'An-Nasr', 'النصر', 3, 30],
  [111, 'Al-Lahab', 'المسد', 5, 30],
  [112, 'Al-Ikhlas', 'الإخلاص', 4, 30],
  [113, 'Al-Falaq', 'الفلق', 5, 30],
  [114, 'An-Nas', 'الناس', 6, 30],
];

let schemaReadyPromise: Promise<void> | null = null;

export function resetSchemaReadyFlag(): void {
  schemaReadyPromise = null;
}

/**
 * Inisialisasi skema tabel & master_surah secara malas (lazy) & idempoten pada Neon PostgreSQL.
 * Tidak dijalankan secara eager saat server boot.
 */
export async function ensureNeonSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (schemaReadyPromise) {
    return schemaReadyPromise;
  }

  schemaReadyPromise = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id BIGSERIAL PRIMARY KEY,
        username VARCHAR(60) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        nama_lengkap VARCHAR(120) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'guru', 'kepsek', 'ortu')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS santri (
        id BIGSERIAL PRIMARY KEY,
        nis VARCHAR(30) NOT NULL UNIQUE,
        nama_lengkap VARCHAR(120) NOT NULL,
        kelas VARCHAR(60) NOT NULL CHECK (
          kelas IN ('Pra-Iqro''', 'Iqro'' 1–3', 'Iqro'' 4–6 & Tahfidz')
        ),
        target_juz NUMERIC(4, 1) NOT NULL DEFAULT 1.0 CHECK (target_juz > 0 AND target_juz <= 30),
        nama_wali VARCHAR(120) NOT NULL,
        no_wa_wali VARCHAR(25) NOT NULL,
        wali_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS master_surah (
        id BIGSERIAL PRIMARY KEY,
        nomor_surah SMALLINT NOT NULL UNIQUE CHECK (nomor_surah BETWEEN 1 AND 114),
        nama_surah VARCHAR(80) NOT NULL,
        nama_arab VARCHAR(80) NOT NULL DEFAULT '',
        jumlah_ayat SMALLINT NOT NULL CHECK (jumlah_ayat > 0),
        juz SMALLINT NOT NULL CHECK (juz BETWEEN 1 AND 30)
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS setoran_tahfidz (
        id BIGSERIAL PRIMARY KEY,
        santri_id BIGINT NOT NULL REFERENCES santri(id) ON DELETE CASCADE,
        guru_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
        surah_id BIGINT NOT NULL REFERENCES master_surah(id) ON DELETE RESTRICT,
        jenis_setoran VARCHAR(20) NOT NULL CHECK (jenis_setoran IN ('ziyadah', 'murajaah')),
        ayat_mulai SMALLINT NOT NULL CHECK (ayat_mulai >= 1),
        ayat_selesai SMALLINT NOT NULL CHECK (ayat_selesai >= ayat_mulai),
        nilai_kelancaran NUMERIC(5, 2) NOT NULL CHECK (nilai_kelancaran BETWEEN 0 AND 100),
        nilai_tajwid NUMERIC(5, 2) NOT NULL CHECK (nilai_tajwid BETWEEN 0 AND 100),
        nilai_akhir NUMERIC(5, 2) NOT NULL CHECK (nilai_akhir BETWEEN 0 AND 100),
        status_lulus VARCHAR(20) NOT NULL CHECK (status_lulus IN ('lancar', 'ulang')),
        catatan TEXT NOT NULL DEFAULT '',
        tanggal_setoran DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS user_sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_santri_wali_user_id ON santri(wali_user_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_santri_kelas ON santri(kelas)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_master_surah_juz ON master_surah(juz)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_santri_id ON setoran_tahfidz(santri_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_guru_id ON setoran_tahfidz(guru_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_surah_id ON setoran_tahfidz(surah_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_tanggal ON setoran_tahfidz(tanggal_setoran DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_jenis ON setoran_tahfidz(jenis_setoran)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_setoran_santri_tanggal ON setoran_tahfidz(santri_id, tanggal_setoran DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at)`;

    // Seed referensi Al-Fatihah & Juz 30 jika belum lengkap
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM master_surah`;
    const cnt = Number((countRows[0] as Record<string, unknown>)?.cnt ?? 0);
    if (cnt < MASTER_SURAH_SEED.length) {
      for (const [nomor, latin, arab, ayat, juz] of MASTER_SURAH_SEED) {
        await sql`
          INSERT INTO master_surah (nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz)
          VALUES (${nomor}, ${latin}, ${arab}, ${ayat}, ${juz})
          ON CONFLICT (nomor_surah) DO NOTHING
        `;
      }
    }
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });

  return schemaReadyPromise;
}

export async function getNeonUserCount(): Promise<number> {
  await ensureNeonSchema();
  const rows = await sql`SELECT COUNT(*)::int AS cnt FROM users`;
  return Number((rows[0] as Record<string, unknown>)?.cnt ?? 0);
}

/**
 * Bootstrap satu kali akun Admin pertama (hanya diizinkan jika tabel users masih kosong).
 */
export async function bootstrapFirstAdmin(input: {
  username: string;
  password: string;
  nama_lengkap: string;
  include_sample_data: boolean;
}): Promise<SafeUser> {
  await ensureNeonSchema();

  const existingCount = await getNeonUserCount();
  if (existingCount > 0) {
    throw new Error('ALREADY_INITIALIZED');
  }

  const password_hash = hashPassword(input.password);
  const inserted = await sql`
    INSERT INTO users (username, password_hash, nama_lengkap, role)
    VALUES (${input.username}, ${password_hash}, ${input.nama_lengkap}, 'admin')
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  const r = inserted[0] as Record<string, unknown>;
  const adminUser: SafeUser = {
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: r.role as UserRole,
    created_at: String(r.created_at),
  };

  if (input.include_sample_data) {
    await seedSampleAcademicData(adminUser.id);
  }

  return adminUser;
}

async function seedSampleAcademicData(guruId: number): Promise<void> {
  const santriCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM santri`;
  if (Number((santriCountRows[0] as Record<string, unknown>)?.cnt ?? 0) > 0) {
    return;
  }

  const santriSeed: Array<[string, string, string, number, string, string]> = [
    ['TPQ-2025-001', 'Aisyah Putri Ramadhani', "Iqro' 4–6 & Tahfidz", 1.0, 'Bapak Hendra Wijaya', '6281234567801'],
    ['TPQ-2025-002', 'Muhammad Rizky Pratama', "Iqro' 4–6 & Tahfidz", 1.5, 'Ibu Dewi Lestari', '6281234567802'],
    ['TPQ-2025-003', 'Nabila Azzahra', "Iqro' 1–3", 1.0, 'Bapak Dedi Kurniawan', '6281234567803'],
    ['TPQ-2025-004', 'Fajar Sidik Maulana', "Iqro' 4–6 & Tahfidz", 1.0, 'Bapak Agus Salim', '6281234567804'],
    ['TPQ-2025-005', 'Siti Khadijah', "Pra-Iqro'", 0.5, 'Ibu Rina Marlina', '6281234567805'],
    ['TPQ-2025-006', 'Zaidan Al-Farizi', "Iqro' 1–3", 1.0, 'Bapak Wahyu Saputra', '6281234567806'],
  ];

  for (const [nis, nama, kelas, target, wali, wa] of santriSeed) {
    await sql`
      INSERT INTO santri (nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali)
      VALUES (${nis}, ${nama}, ${kelas}, ${target}, ${wali}, ${wa})
      ON CONFLICT (nis) DO NOTHING
    `;
  }

  const setoranSeed: Array<[string, number, string, number, number, number, number, number, string, string, number]> = [
    ['TPQ-2025-001', 78, 'ziyadah', 1, 15, 92, 90, 91, 'lancar', 'Makharijul huruf sangat jelas, irama tartil terjaga.', 1],
    ['TPQ-2025-001', 112, 'murajaah', 1, 4, 96, 94, 95, 'lancar', 'Sangat lancar dan konsisten tanpa berhenti.', 4],
    ['TPQ-2025-001', 93, 'ziyadah', 1, 11, 88, 86, 87, 'lancar', 'Perhatikan panjang mad asli pada ayat 3 dan 6.', 7],
    ['TPQ-2025-002', 79, 'ziyadah', 1, 18, 84, 82, 83, 'lancar', 'Bagus, tinggal perkuat bacaan ghunnah di ayat 11.', 0],
    ['TPQ-2025-002', 78, 'murajaah', 1, 20, 72, 68, 70, 'ulang', 'Masih terbata-bata di ayat 12–16, mohon diulang di rumah bersama orang tua.', 3],
    ['TPQ-2025-003', 105, 'ziyadah', 1, 5, 90, 88, 89, 'lancar', 'Hafalan mantap, suara lantang dan percaya diri.', 1],
    ['TPQ-2025-003', 103, 'murajaah', 1, 3, 94, 92, 93, 'lancar', 'Sangat baik, tajwid qalqalah sudah tepat.', 5],
    ['TPQ-2025-004', 80, 'ziyadah', 1, 16, 70, 74, 72, 'ulang', 'Perlu melatih transisi ayat 9–14 agar tidak tertukar.', 2],
    ['TPQ-2025-004', 94, 'murajaah', 1, 8, 86, 84, 85, 'lancar', 'Sudah jauh lebih lancar dibanding pekan lalu.', 6],
    ['TPQ-2025-005', 1, 'murajaah', 1, 7, 88, 85, 86.5, 'lancar', 'Al-Fatihah sudah sangat baik, perhatikan tasydid pada ayat 7.', 0],
    ['TPQ-2025-006', 113, 'ziyadah', 1, 5, 80, 78, 79, 'lancar', 'Makhraj huruf ain dan qaf sudah cukup baik.', 2],
    ['TPQ-2025-006', 114, 'ziyadah', 1, 6, 74, 66, 70, 'ulang', 'Perbaiki dengung pada huruf nun bertasydid dan ulangi besok pagi.', 8],
  ];

  for (const [nis, nomorSurah, jenis, mulai, selesai, lancar, tajwid, akhir, status, catatan, daysAgo] of setoranSeed) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const iso = d.toISOString().slice(0, 10);
    await sql`
      INSERT INTO setoran_tahfidz (
        santri_id, guru_id, surah_id, jenis_setoran, ayat_mulai, ayat_selesai,
        nilai_kelancaran, nilai_tajwid, nilai_akhir, status_lulus, catatan, tanggal_setoran
      )
      SELECT s.id, ${guruId}, ms.id, ${jenis}, ${mulai}, ${selesai},
             ${lancar}, ${tajwid}, ${akhir}, ${status}, ${catatan}, ${iso}::date
      FROM santri s
      INNER JOIN master_surah ms ON ms.nomor_surah = ${nomorSurah}
      WHERE s.nis = ${nis}
      LIMIT 1
    `;
  }
}
