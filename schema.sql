-- =============================================================================
-- SISTEM TAHFIDZ & SETORAN HAFALAN SISWA TPQ ULUL ALBAB
-- Yayasan Adrikma Ulul Albab, Cileungsi - Bogor
-- Dialect: PostgreSQL (Neon Serverless PostgreSQL)
-- =============================================================================

-- Pastikan ekstensi standar tersedia jika ingin menggunakan fungsi UUID (opsional).
-- Di skema ini kita menggunakan BIGSERIAL agar indeks foreign key ringkas & cepat.

DROP TABLE IF EXISTS setoran_tahfidz CASCADE;
DROP TABLE IF EXISTS santri CASCADE;
DROP TABLE IF EXISTS master_surah CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Tabel Users (RBAC: admin, guru, kepsek, ortu)
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'guru', 'kepsek', 'ortu')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Santri
CREATE TABLE santri (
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
);

-- 3. Tabel Master Surah (Al-Fatihah & Juz 30 An-Naba s.d. An-Nas)
CREATE TABLE master_surah (
    id BIGSERIAL PRIMARY KEY,
    nomor_surah SMALLINT NOT NULL UNIQUE CHECK (nomor_surah BETWEEN 1 AND 114),
    nama_surah VARCHAR(80) NOT NULL,
    nama_arab VARCHAR(80) NOT NULL DEFAULT '',
    jumlah_ayat SMALLINT NOT NULL CHECK (jumlah_ayat > 0),
    juz SMALLINT NOT NULL CHECK (juz BETWEEN 1 AND 30)
);

-- 4. Tabel Setoran Tahfidz (Ziyadah & Muraja'ah)
CREATE TABLE setoran_tahfidz (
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
);

-- =============================================================================
-- INDEXES UNTUK PERFORMA QUERY & FILTER RBAC
-- =============================================================================
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_santri_wali_user_id ON santri(wali_user_id);
CREATE INDEX idx_santri_kelas ON santri(kelas);
CREATE INDEX idx_master_surah_juz ON master_surah(juz);
CREATE INDEX idx_setoran_santri_id ON setoran_tahfidz(santri_id);
CREATE INDEX idx_setoran_guru_id ON setoran_tahfidz(guru_id);
CREATE INDEX idx_setoran_surah_id ON setoran_tahfidz(surah_id);
CREATE INDEX idx_setoran_tanggal ON setoran_tahfidz(tanggal_setoran DESC);
CREATE INDEX idx_setoran_jenis ON setoran_tahfidz(jenis_setoran);
CREATE INDEX idx_setoran_santri_tanggal ON setoran_tahfidz(santri_id, tanggal_setoran DESC);

-- 5. Tabel Sesi Login (opaque token disimpan sebagai hash SHA-256, aman untuk serverless)
CREATE TABLE user_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);
