// server/app.ts
import "dotenv/config";
import express from "express";
import { z } from "zod";

// server/auth.ts
import crypto from "node:crypto";

// lib/db.js
import { neon } from "@neondatabase/serverless";
function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.startsWith("postgres"));
}
var cachedSql = null;
function getSql() {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL belum dikonfigurasi pada environment server.");
  }
  if (!cachedSql) {
    cachedSql = neon(process.env.DATABASE_URL);
  }
  return cachedSql;
}
var sql = new Proxy(() => {
}, {
  apply(_target, _thisArg, args) {
    return getSql()(...args);
  },
  get(_target, prop) {
    return getSql()[prop];
  }
});

// server/bootstrap.ts
var MASTER_SURAH_SEED = [
  [1, "Al-Fatihah", "\u0627\u0644\u0641\u0627\u062A\u062D\u0629", 7, 1],
  [78, "An-Naba'", "\u0627\u0644\u0646\u0628\u0623", 40, 30],
  [79, "An-Nazi'at", "\u0627\u0644\u0646\u0627\u0632\u0639\u0627\u062A", 46, 30],
  [80, "'Abasa", "\u0639\u0628\u0633", 42, 30],
  [81, "At-Takwir", "\u0627\u0644\u062A\u0643\u0648\u064A\u0631", 29, 30],
  [82, "Al-Infitar", "\u0627\u0644\u0627\u0646\u0641\u0637\u0627\u0631", 19, 30],
  [83, "Al-Mutaffifin", "\u0627\u0644\u0645\u0637\u0641\u0641\u064A\u0646", 36, 30],
  [84, "Al-Insyiqaq", "\u0627\u0644\u0627\u0646\u0634\u0642\u0627\u0642", 25, 30],
  [85, "Al-Buruj", "\u0627\u0644\u0628\u0631\u0648\u062C", 22, 30],
  [86, "At-Tariq", "\u0627\u0644\u0637\u0627\u0631\u0642", 17, 30],
  [87, "Al-A'la", "\u0627\u0644\u0623\u0639\u0644\u0649", 19, 30],
  [88, "Al-Gasyiyah", "\u0627\u0644\u063A\u0627\u0634\u064A\u0629", 26, 30],
  [89, "Al-Fajr", "\u0627\u0644\u0641\u062C\u0631", 30, 30],
  [90, "Al-Balad", "\u0627\u0644\u0628\u0644\u062F", 20, 30],
  [91, "Asy-Syams", "\u0627\u0644\u0634\u0645\u0633", 15, 30],
  [92, "Al-Lail", "\u0627\u0644\u0644\u064A\u0644", 21, 30],
  [93, "Ad-Duha", "\u0627\u0644\u0636\u062D\u0649", 11, 30],
  [94, "Asy-Syarh", "\u0627\u0644\u0634\u0631\u062D", 8, 30],
  [95, "At-Tin", "\u0627\u0644\u062A\u064A\u0646", 8, 30],
  [96, "Al-'Alaq", "\u0627\u0644\u0639\u0644\u0642", 19, 30],
  [97, "Al-Qadr", "\u0627\u0644\u0642\u062F\u0631", 5, 30],
  [98, "Al-Bayyinah", "\u0627\u0644\u0628\u064A\u0646\u0629", 8, 30],
  [99, "Az-Zalzalah", "\u0627\u0644\u0632\u0644\u0632\u0644\u0629", 8, 30],
  [100, "Al-'Adiyat", "\u0627\u0644\u0639\u0627\u062F\u064A\u0627\u062A", 11, 30],
  [101, "Al-Qari'ah", "\u0627\u0644\u0642\u0627\u0631\u0639\u0629", 11, 30],
  [102, "At-Takasur", "\u0627\u0644\u062A\u0643\u0627\u062B\u0631", 8, 30],
  [103, "Al-'Asr", "\u0627\u0644\u0639\u0635\u0631", 3, 30],
  [104, "Al-Humazah", "\u0627\u0644\u0647\u0645\u0632\u0629", 9, 30],
  [105, "Al-Fil", "\u0627\u0644\u0641\u064A\u0644", 5, 30],
  [106, "Quraisy", "\u0642\u0631\u064A\u0634", 4, 30],
  [107, "Al-Ma'un", "\u0627\u0644\u0645\u0627\u0639\u0648\u0646", 7, 30],
  [108, "Al-Kausar", "\u0627\u0644\u0643\u0648\u062B\u0631", 3, 30],
  [109, "Al-Kafirun", "\u0627\u0644\u0643\u0627\u0641\u0631\u0648\u0646", 6, 30],
  [110, "An-Nasr", "\u0627\u0644\u0646\u0635\u0631", 3, 30],
  [111, "Al-Lahab", "\u0627\u0644\u0645\u0633\u062F", 5, 30],
  [112, "Al-Ikhlas", "\u0627\u0644\u0625\u062E\u0644\u0627\u0635", 4, 30],
  [113, "Al-Falaq", "\u0627\u0644\u0641\u0644\u0642", 5, 30],
  [114, "An-Nas", "\u0627\u0644\u0646\u0627\u0633", 6, 30]
];
var schemaReadyPromise = null;
async function ensureNeonSchema() {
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
    const countRows = await sql`SELECT COUNT(*)::int AS cnt FROM master_surah`;
    const cnt = Number(countRows[0]?.cnt ?? 0);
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
async function getNeonUserCount() {
  await ensureNeonSchema();
  const rows = await sql`SELECT COUNT(*)::int AS cnt FROM users`;
  return Number(rows[0]?.cnt ?? 0);
}
async function bootstrapFirstAdmin(input) {
  await ensureNeonSchema();
  const existingCount = await getNeonUserCount();
  if (existingCount > 0) {
    throw new Error("ALREADY_INITIALIZED");
  }
  const password_hash = hashPassword(input.password);
  const inserted = await sql`
    INSERT INTO users (username, password_hash, nama_lengkap, role)
    VALUES (${input.username}, ${password_hash}, ${input.nama_lengkap}, 'admin')
    RETURNING id, username, nama_lengkap, role, created_at
  `;
  const r = inserted[0];
  const adminUser = {
    id: Number(r.id),
    username: String(r.username),
    nama_lengkap: String(r.nama_lengkap),
    role: r.role,
    created_at: String(r.created_at)
  };
  if (input.include_sample_data) {
    await seedSampleAcademicData(adminUser.id);
  }
  return adminUser;
}
async function seedSampleAcademicData(guruId) {
  const santriCountRows = await sql`SELECT COUNT(*)::int AS cnt FROM santri`;
  if (Number(santriCountRows[0]?.cnt ?? 0) > 0) {
    return;
  }
  const santriSeed = [
    ["TPQ-2025-001", "Aisyah Putri Ramadhani", "Iqro' 4\u20136 & Tahfidz", 1, "Bapak Hendra Wijaya", "6281234567801"],
    ["TPQ-2025-002", "Muhammad Rizky Pratama", "Iqro' 4\u20136 & Tahfidz", 1.5, "Ibu Dewi Lestari", "6281234567802"],
    ["TPQ-2025-003", "Nabila Azzahra", "Iqro' 1\u20133", 1, "Bapak Dedi Kurniawan", "6281234567803"],
    ["TPQ-2025-004", "Fajar Sidik Maulana", "Iqro' 4\u20136 & Tahfidz", 1, "Bapak Agus Salim", "6281234567804"],
    ["TPQ-2025-005", "Siti Khadijah", "Pra-Iqro'", 0.5, "Ibu Rina Marlina", "6281234567805"],
    ["TPQ-2025-006", "Zaidan Al-Farizi", "Iqro' 1\u20133", 1, "Bapak Wahyu Saputra", "6281234567806"]
  ];
  for (const [nis, nama, kelas, target, wali, wa] of santriSeed) {
    await sql`
      INSERT INTO santri (nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali)
      VALUES (${nis}, ${nama}, ${kelas}, ${target}, ${wali}, ${wa})
      ON CONFLICT (nis) DO NOTHING
    `;
  }
  const setoranSeed = [
    ["TPQ-2025-001", 78, "ziyadah", 1, 15, 92, 90, 91, "lancar", "Makharijul huruf sangat jelas, irama tartil terjaga.", 1],
    ["TPQ-2025-001", 112, "murajaah", 1, 4, 96, 94, 95, "lancar", "Sangat lancar dan konsisten tanpa berhenti.", 4],
    ["TPQ-2025-001", 93, "ziyadah", 1, 11, 88, 86, 87, "lancar", "Perhatikan panjang mad asli pada ayat 3 dan 6.", 7],
    ["TPQ-2025-002", 79, "ziyadah", 1, 18, 84, 82, 83, "lancar", "Bagus, tinggal perkuat bacaan ghunnah di ayat 11.", 0],
    ["TPQ-2025-002", 78, "murajaah", 1, 20, 72, 68, 70, "ulang", "Masih terbata-bata di ayat 12\u201316, mohon diulang di rumah bersama orang tua.", 3],
    ["TPQ-2025-003", 105, "ziyadah", 1, 5, 90, 88, 89, "lancar", "Hafalan mantap, suara lantang dan percaya diri.", 1],
    ["TPQ-2025-003", 103, "murajaah", 1, 3, 94, 92, 93, "lancar", "Sangat baik, tajwid qalqalah sudah tepat.", 5],
    ["TPQ-2025-004", 80, "ziyadah", 1, 16, 70, 74, 72, "ulang", "Perlu melatih transisi ayat 9\u201314 agar tidak tertukar.", 2],
    ["TPQ-2025-004", 94, "murajaah", 1, 8, 86, 84, 85, "lancar", "Sudah jauh lebih lancar dibanding pekan lalu.", 6],
    ["TPQ-2025-005", 1, "murajaah", 1, 7, 88, 85, 86.5, "lancar", "Al-Fatihah sudah sangat baik, perhatikan tasydid pada ayat 7.", 0],
    ["TPQ-2025-006", 113, "ziyadah", 1, 5, 80, 78, 79, "lancar", "Makhraj huruf ain dan qaf sudah cukup baik.", 2],
    ["TPQ-2025-006", 114, "ziyadah", 1, 6, 74, 66, 70, "ulang", "Perbaiki dengung pada huruf nun bertasydid dan ulangi besok pagi.", 8]
  ];
  for (const [nis, nomorSurah, jenis, mulai, selesai, lancar, tajwid, akhir, status, catatan, daysAgo] of setoranSeed) {
    const d = /* @__PURE__ */ new Date();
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

// server/auth.ts
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 12;
var memorySessions = /* @__PURE__ */ new Map();
function hashToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}
function verifyPassword(plain, storedHash) {
  if (!plain || !storedHash || !storedHash.startsWith("scrypt$")) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3) {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}
async function createSessionToken(user) {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expIso = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  if (isDatabaseConfigured()) {
    await ensureNeonSchema();
    await sql`DELETE FROM user_sessions WHERE expires_at < NOW()`;
    await sql`
      INSERT INTO user_sessions (token_hash, user_id, expires_at)
      VALUES (${tokenHash}, ${user.id}, ${expIso}::timestamptz)
    `;
  } else {
    memorySessions.set(tokenHash, { user, exp: Date.now() + TOKEN_TTL_MS });
  }
  return rawToken;
}
async function revokeSessionToken(rawToken) {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  if (isDatabaseConfigured()) {
    await ensureNeonSchema();
    await sql`DELETE FROM user_sessions WHERE token_hash = ${tokenHash}`;
  } else {
    memorySessions.delete(tokenHash);
  }
}
function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}
async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Silakan masuk terlebih dahulu." });
    return;
  }
  const tokenHash = hashToken(token);
  try {
    if (isDatabaseConfigured()) {
      await ensureNeonSchema();
      const rows = await sql`
        SELECT u.id, u.username, u.nama_lengkap, u.role, u.created_at
        FROM user_sessions s
        INNER JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ${tokenHash}
          AND s.expires_at > NOW()
        LIMIT 1
      `;
      if (!rows.length) {
        res.status(401).json({ error: "Sesi Anda telah berakhir. Silakan masuk kembali." });
        return;
      }
      const r = rows[0];
      req.user = {
        id: Number(r.id),
        username: String(r.username),
        nama_lengkap: String(r.nama_lengkap),
        role: r.role,
        created_at: String(r.created_at)
      };
      next();
      return;
    }
    const session = memorySessions.get(tokenHash);
    if (!session || session.exp < Date.now()) {
      memorySessions.delete(tokenHash);
      res.status(401).json({ error: "Sesi Anda telah berakhir. Silakan masuk kembali." });
      return;
    }
    req.user = session.user;
    next();
  } catch (err) {
    console.error("Session verification error:", err);
    res.status(503).json({ error: "Gagal memverifikasi sesi ke database. Silakan coba lagi." });
  }
}
function requireRoles(allowed) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: "Silakan masuk terlebih dahulu." });
      return;
    }
    if (!allowed.includes(req.user.role)) {
      res.status(403).json({ error: "Anda tidak memiliki hak akses untuk tindakan ini." });
      return;
    }
    next();
  };
}

// server/store.ts
import crypto2 from "node:crypto";
function isoDateDaysAgo(days) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}
function calculateScore(kelancaran, tajwid) {
  const raw = (kelancaran + tajwid) / 2;
  const nilai_akhir = Math.round(raw * 100) / 100;
  const status_lulus = nilai_akhir >= 75 ? "lancar" : "ulang";
  return { nilai_akhir, status_lulus };
}
function isNeonActive() {
  return isDatabaseConfigured();
}
var nowIso = (/* @__PURE__ */ new Date()).toISOString();
function randomUnusableHash() {
  return hashPassword(crypto2.randomBytes(24).toString("hex"));
}
var memoryUsers = [
  { id: 1, username: "admin", password_hash: randomUnusableHash(), nama_lengkap: "H. Abdul Karim", role: "admin", created_at: nowIso },
  { id: 2, username: "guru_ahmad", password_hash: randomUnusableHash(), nama_lengkap: "Ustadz Ahmad Fauzi", role: "guru", created_at: nowIso },
  { id: 3, username: "kepsek_hidayat", password_hash: randomUnusableHash(), nama_lengkap: "Ustadz Rahmat Hidayat", role: "kepsek", created_at: nowIso },
  { id: 4, username: "ortu_aisyah", password_hash: randomUnusableHash(), nama_lengkap: "Bapak Hendra Wijaya", role: "ortu", created_at: nowIso }
];
var memorySurah = [
  { id: 1, nomor_surah: 1, nama_surah: "Al-Fatihah", nama_arab: "\u0627\u0644\u0641\u0627\u062A\u062D\u0629", jumlah_ayat: 7, juz: 1 },
  { id: 2, nomor_surah: 78, nama_surah: "An-Naba'", nama_arab: "\u0627\u0644\u0646\u0628\u0623", jumlah_ayat: 40, juz: 30 },
  { id: 3, nomor_surah: 79, nama_surah: "An-Nazi'at", nama_arab: "\u0627\u0644\u0646\u0627\u0632\u0639\u0627\u062A", jumlah_ayat: 46, juz: 30 },
  { id: 4, nomor_surah: 80, nama_surah: "'Abasa", nama_arab: "\u0639\u0628\u0633", jumlah_ayat: 42, juz: 30 },
  { id: 5, nomor_surah: 81, nama_surah: "At-Takwir", nama_arab: "\u0627\u0644\u062A\u0643\u0648\u064A\u0631", jumlah_ayat: 29, juz: 30 },
  { id: 6, nomor_surah: 82, nama_surah: "Al-Infitar", nama_arab: "\u0627\u0644\u0627\u0646\u0641\u0637\u0627\u0631", jumlah_ayat: 19, juz: 30 },
  { id: 7, nomor_surah: 83, nama_surah: "Al-Mutaffifin", nama_arab: "\u0627\u0644\u0645\u0637\u0641\u0641\u064A\u0646", jumlah_ayat: 36, juz: 30 },
  { id: 8, nomor_surah: 84, nama_surah: "Al-Insyiqaq", nama_arab: "\u0627\u0644\u0627\u0646\u0634\u0642\u0627\u0642", jumlah_ayat: 25, juz: 30 },
  { id: 9, nomor_surah: 85, nama_surah: "Al-Buruj", nama_arab: "\u0627\u0644\u0628\u0631\u0648\u062C", jumlah_ayat: 22, juz: 30 },
  { id: 10, nomor_surah: 86, nama_surah: "At-Tariq", nama_arab: "\u0627\u0644\u0637\u0627\u0631\u0642", jumlah_ayat: 17, juz: 30 },
  { id: 11, nomor_surah: 87, nama_surah: "Al-A'la", nama_arab: "\u0627\u0644\u0623\u0639\u0644\u0649", jumlah_ayat: 19, juz: 30 },
  { id: 12, nomor_surah: 88, nama_surah: "Al-Gasyiyah", nama_arab: "\u0627\u0644\u063A\u0627\u0634\u064A\u0629", jumlah_ayat: 26, juz: 30 },
  { id: 13, nomor_surah: 89, nama_surah: "Al-Fajr", nama_arab: "\u0627\u0644\u0641\u062C\u0631", jumlah_ayat: 30, juz: 30 },
  { id: 14, nomor_surah: 90, nama_surah: "Al-Balad", nama_arab: "\u0627\u0644\u0628\u0644\u062F", jumlah_ayat: 20, juz: 30 },
  { id: 15, nomor_surah: 91, nama_surah: "Asy-Syams", nama_arab: "\u0627\u0644\u0634\u0645\u0633", jumlah_ayat: 15, juz: 30 },
  { id: 16, nomor_surah: 92, nama_surah: "Al-Lail", nama_arab: "\u0627\u0644\u0644\u064A\u0644", jumlah_ayat: 21, juz: 30 },
  { id: 17, nomor_surah: 93, nama_surah: "Ad-Duha", nama_arab: "\u0627\u0644\u0636\u062D\u0649", jumlah_ayat: 11, juz: 30 },
  { id: 18, nomor_surah: 94, nama_surah: "Asy-Syarh", nama_arab: "\u0627\u0644\u0634\u0631\u062D", jumlah_ayat: 8, juz: 30 },
  { id: 19, nomor_surah: 95, nama_surah: "At-Tin", nama_arab: "\u0627\u0644\u062A\u064A\u0646", jumlah_ayat: 8, juz: 30 },
  { id: 20, nomor_surah: 96, nama_surah: "Al-'Alaq", nama_arab: "\u0627\u0644\u0639\u0644\u0642", jumlah_ayat: 19, juz: 30 },
  { id: 21, nomor_surah: 97, nama_surah: "Al-Qadr", nama_arab: "\u0627\u0644\u0642\u062F\u0631", jumlah_ayat: 5, juz: 30 },
  { id: 22, nomor_surah: 98, nama_surah: "Al-Bayyinah", nama_arab: "\u0627\u0644\u0628\u064A\u0646\u0629", jumlah_ayat: 8, juz: 30 },
  { id: 23, nomor_surah: 99, nama_surah: "Az-Zalzalah", nama_arab: "\u0627\u0644\u0632\u0644\u0632\u0644\u0629", jumlah_ayat: 8, juz: 30 },
  { id: 24, nomor_surah: 100, nama_surah: "Al-'Adiyat", nama_arab: "\u0627\u0644\u0639\u0627\u062F\u064A\u0627\u062A", jumlah_ayat: 11, juz: 30 },
  { id: 25, nomor_surah: 101, nama_surah: "Al-Qari'ah", nama_arab: "\u0627\u0644\u0642\u0627\u0631\u0639\u0629", jumlah_ayat: 11, juz: 30 },
  { id: 26, nomor_surah: 102, nama_surah: "At-Takasur", nama_arab: "\u0627\u0644\u062A\u0643\u0627\u062B\u0631", jumlah_ayat: 8, juz: 30 },
  { id: 27, nomor_surah: 103, nama_surah: "Al-'Asr", nama_arab: "\u0627\u0644\u0639\u0635\u0631", jumlah_ayat: 3, juz: 30 },
  { id: 28, nomor_surah: 104, nama_surah: "Al-Humazah", nama_arab: "\u0627\u0644\u0647\u0645\u0632\u0629", jumlah_ayat: 9, juz: 30 },
  { id: 29, nomor_surah: 105, nama_surah: "Al-Fil", nama_arab: "\u0627\u0644\u0641\u064A\u0644", jumlah_ayat: 5, juz: 30 },
  { id: 30, nomor_surah: 106, nama_surah: "Quraisy", nama_arab: "\u0642\u0631\u064A\u0634", jumlah_ayat: 4, juz: 30 },
  { id: 31, nomor_surah: 107, nama_surah: "Al-Ma'un", nama_arab: "\u0627\u0644\u0645\u0627\u0639\u0648\u0646", jumlah_ayat: 7, juz: 30 },
  { id: 32, nomor_surah: 108, nama_surah: "Al-Kausar", nama_arab: "\u0627\u0644\u0643\u0648\u062B\u0631", jumlah_ayat: 3, juz: 30 },
  { id: 33, nomor_surah: 109, nama_surah: "Al-Kafirun", nama_arab: "\u0627\u0644\u0643\u0627\u0641\u0631\u0648\u0646", jumlah_ayat: 6, juz: 30 },
  { id: 34, nomor_surah: 110, nama_surah: "An-Nasr", nama_arab: "\u0627\u0644\u0646\u0635\u0631", jumlah_ayat: 3, juz: 30 },
  { id: 35, nomor_surah: 111, nama_surah: "Al-Lahab", nama_arab: "\u0627\u0644\u0645\u0633\u062F", jumlah_ayat: 5, juz: 30 },
  { id: 36, nomor_surah: 112, nama_surah: "Al-Ikhlas", nama_arab: "\u0627\u0644\u0625\u062E\u0644\u0627\u0635", jumlah_ayat: 4, juz: 30 },
  { id: 37, nomor_surah: 113, nama_surah: "Al-Falaq", nama_arab: "\u0627\u0644\u0641\u0644\u0642", jumlah_ayat: 5, juz: 30 },
  { id: 38, nomor_surah: 114, nama_surah: "An-Nas", nama_arab: "\u0627\u0644\u0646\u0627\u0633", jumlah_ayat: 6, juz: 30 }
];
var memorySantri = [
  { id: 1, nis: "TPQ-2025-001", nama_lengkap: "Aisyah Putri Ramadhani", kelas: "Iqro' 4\u20136 & Tahfidz", target_juz: 1, nama_wali: "Bapak Hendra Wijaya", no_wa_wali: "6281234567801", wali_user_id: 4, created_at: nowIso },
  { id: 2, nis: "TPQ-2025-002", nama_lengkap: "Muhammad Rizky Pratama", kelas: "Iqro' 4\u20136 & Tahfidz", target_juz: 1.5, nama_wali: "Ibu Dewi Lestari", no_wa_wali: "6281234567802", wali_user_id: null, created_at: nowIso },
  { id: 3, nis: "TPQ-2025-003", nama_lengkap: "Nabila Azzahra", kelas: "Iqro' 1\u20133", target_juz: 1, nama_wali: "Bapak Dedi Kurniawan", no_wa_wali: "6281234567803", wali_user_id: null, created_at: nowIso },
  { id: 4, nis: "TPQ-2025-004", nama_lengkap: "Fajar Sidik Maulana", kelas: "Iqro' 4\u20136 & Tahfidz", target_juz: 1, nama_wali: "Bapak Agus Salim", no_wa_wali: "6281234567804", wali_user_id: null, created_at: nowIso },
  { id: 5, nis: "TPQ-2025-005", nama_lengkap: "Siti Khadijah", kelas: "Pra-Iqro'", target_juz: 0.5, nama_wali: "Ibu Rina Marlina", no_wa_wali: "6281234567805", wali_user_id: null, created_at: nowIso },
  { id: 6, nis: "TPQ-2025-006", nama_lengkap: "Zaidan Al-Farizi", kelas: "Iqro' 1\u20133", target_juz: 1, nama_wali: "Bapak Wahyu Saputra", no_wa_wali: "6281234567806", wali_user_id: null, created_at: nowIso }
];
var memorySetoran = [
  { id: 1, santri_id: 1, guru_id: 2, surah_id: 2, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 15, nilai_kelancaran: 92, nilai_tajwid: 90, nilai_akhir: 91, status_lulus: "lancar", catatan: "Makharijul huruf sangat jelas, irama tartil terjaga.", tanggal_setoran: isoDateDaysAgo(1), created_at: nowIso },
  { id: 2, santri_id: 1, guru_id: 2, surah_id: 36, jenis_setoran: "murajaah", ayat_mulai: 1, ayat_selesai: 4, nilai_kelancaran: 96, nilai_tajwid: 94, nilai_akhir: 95, status_lulus: "lancar", catatan: "Sangat lancar dan konsisten tanpa berhenti.", tanggal_setoran: isoDateDaysAgo(4), created_at: nowIso },
  { id: 3, santri_id: 1, guru_id: 2, surah_id: 17, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 11, nilai_kelancaran: 88, nilai_tajwid: 86, nilai_akhir: 87, status_lulus: "lancar", catatan: "Perhatikan panjang mad asli pada ayat 3 dan 6.", tanggal_setoran: isoDateDaysAgo(7), created_at: nowIso },
  { id: 4, santri_id: 2, guru_id: 2, surah_id: 3, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 18, nilai_kelancaran: 84, nilai_tajwid: 82, nilai_akhir: 83, status_lulus: "lancar", catatan: "Bagus, tinggal perkuat bacaan ghunnah di ayat 11.", tanggal_setoran: isoDateDaysAgo(0), created_at: nowIso },
  { id: 5, santri_id: 2, guru_id: 2, surah_id: 2, jenis_setoran: "murajaah", ayat_mulai: 1, ayat_selesai: 20, nilai_kelancaran: 72, nilai_tajwid: 68, nilai_akhir: 70, status_lulus: "ulang", catatan: "Masih terbata-bata di ayat 12\u201316, mohon diulang di rumah bersama orang tua.", tanggal_setoran: isoDateDaysAgo(3), created_at: nowIso },
  { id: 6, santri_id: 3, guru_id: 2, surah_id: 29, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 5, nilai_kelancaran: 90, nilai_tajwid: 88, nilai_akhir: 89, status_lulus: "lancar", catatan: "Hafalan mantap, suara lantang dan percaya diri.", tanggal_setoran: isoDateDaysAgo(1), created_at: nowIso },
  { id: 7, santri_id: 3, guru_id: 2, surah_id: 27, jenis_setoran: "murajaah", ayat_mulai: 1, ayat_selesai: 3, nilai_kelancaran: 94, nilai_tajwid: 92, nilai_akhir: 93, status_lulus: "lancar", catatan: "Sangat baik, tajwid qalqalah sudah tepat.", tanggal_setoran: isoDateDaysAgo(5), created_at: nowIso },
  { id: 8, santri_id: 4, guru_id: 2, surah_id: 4, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 16, nilai_kelancaran: 70, nilai_tajwid: 74, nilai_akhir: 72, status_lulus: "ulang", catatan: "Perlu melatih transisi ayat 9\u201314 agar tidak tertukar.", tanggal_setoran: isoDateDaysAgo(2), created_at: nowIso },
  { id: 9, santri_id: 4, guru_id: 2, surah_id: 18, jenis_setoran: "murajaah", ayat_mulai: 1, ayat_selesai: 8, nilai_kelancaran: 86, nilai_tajwid: 84, nilai_akhir: 85, status_lulus: "lancar", catatan: "Sudah jauh lebih lancar dibanding pekan lalu.", tanggal_setoran: isoDateDaysAgo(6), created_at: nowIso },
  { id: 10, santri_id: 5, guru_id: 2, surah_id: 1, jenis_setoran: "murajaah", ayat_mulai: 1, ayat_selesai: 7, nilai_kelancaran: 88, nilai_tajwid: 85, nilai_akhir: 86.5, status_lulus: "lancar", catatan: "Al-Fatihah sudah sangat baik, perhatikan tasydid pada ayat 7.", tanggal_setoran: isoDateDaysAgo(0), created_at: nowIso },
  { id: 11, santri_id: 6, guru_id: 2, surah_id: 37, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 5, nilai_kelancaran: 80, nilai_tajwid: 78, nilai_akhir: 79, status_lulus: "lancar", catatan: "Makhraj huruf ain dan qaf sudah cukup baik.", tanggal_setoran: isoDateDaysAgo(2), created_at: nowIso },
  { id: 12, santri_id: 6, guru_id: 2, surah_id: 38, jenis_setoran: "ziyadah", ayat_mulai: 1, ayat_selesai: 6, nilai_kelancaran: 74, nilai_tajwid: 66, nilai_akhir: 70, status_lulus: "ulang", catatan: "Perbaiki dengung pada huruf nun bertasydid dan ulangi besok pagi.", tanggal_setoran: isoDateDaysAgo(8), created_at: nowIso }
];
var nextUserId = 5;
var nextSantriId = 7;
var nextSurahId = 39;
var nextSetoranId = 13;
var TOTAL_AYAT_JUZ_30 = 564;
function mapSafeUser(u) {
  return {
    id: Number(u.id),
    username: u.username,
    nama_lengkap: u.nama_lengkap,
    role: u.role,
    created_at: String(u.created_at)
  };
}
function hydrateMemorySetoran(row) {
  const santri = memorySantri.find((s) => s.id === row.santri_id);
  const guru = memoryUsers.find((u) => u.id === row.guru_id);
  const surah = memorySurah.find((s) => s.id === row.surah_id);
  return {
    id: row.id,
    santri_id: row.santri_id,
    santri_nama: santri?.nama_lengkap || "Santri",
    santri_nis: santri?.nis || "-",
    santri_kelas: santri?.kelas || "-",
    nama_wali: santri?.nama_wali || "-",
    no_wa_wali: santri?.no_wa_wali || "",
    guru_id: row.guru_id,
    guru_nama: guru?.nama_lengkap || "Guru Tahfidz",
    surah_id: row.surah_id,
    nomor_surah: surah?.nomor_surah || 0,
    nama_surah: surah?.nama_surah || "-",
    nama_arab: surah?.nama_arab || "",
    jumlah_ayat_surah: surah?.jumlah_ayat || 0,
    juz: surah?.juz || 30,
    jenis_setoran: row.jenis_setoran,
    ayat_mulai: row.ayat_mulai,
    ayat_selesai: row.ayat_selesai,
    nilai_kelancaran: row.nilai_kelancaran,
    nilai_tajwid: row.nilai_tajwid,
    nilai_akhir: row.nilai_akhir,
    status_lulus: row.status_lulus,
    catatan: row.catatan,
    tanggal_setoran: row.tanggal_setoran,
    created_at: row.created_at
  };
}
function buildWeeklyTrend(rows) {
  const buckets = /* @__PURE__ */ new Map();
  for (let i = 6; i >= 0; i--) {
    const key = isoDateDaysAgo(i);
    buckets.set(key, { ziyadah: 0, murajaah: 0, sum: 0, count: 0 });
  }
  for (const r of rows) {
    const dateKey = String(r.tanggal_setoran).slice(0, 10);
    const b = buckets.get(dateKey);
    if (!b) continue;
    if (r.jenis_setoran === "ziyadah") b.ziyadah += 1;
    else b.murajaah += 1;
    b.sum += Number(r.nilai_akhir);
    b.count += 1;
  }
  return Array.from(buckets.entries()).map(([dateStr, b]) => {
    const d = /* @__PURE__ */ new Date(`${dateStr}T00:00:00`);
    const label = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
    return {
      label,
      ziyadah: b.ziyadah,
      murajaah: b.murajaah,
      rata_rata: b.count > 0 ? Math.round(b.sum / b.count * 10) / 10 : 0
    };
  });
}
async function findUserByUsername(username) {
  if (isNeonActive()) {
    await ensureNeonSchema();
    const rows = await sql`
      SELECT id, username, password_hash, nama_lengkap, role, created_at
      FROM users
      WHERE LOWER(username) = LOWER(${username})
      LIMIT 1
    `;
    if (!rows.length) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      username: String(r.username),
      password_hash: String(r.password_hash),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role,
      created_at: String(r.created_at)
    };
  }
  return memoryUsers.find((u) => u.username.toLowerCase() === username.toLowerCase()) || null;
}
async function findUserById(id) {
  if (isNeonActive()) {
    await ensureNeonSchema();
    const rows = await sql`
      SELECT id, username, nama_lengkap, role, created_at
      FROM users
      WHERE id = ${id}
      LIMIT 1
    `;
    if (!rows.length) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role,
      created_at: String(r.created_at)
    };
  }
  const u = memoryUsers.find((item) => item.id === id);
  return u ? mapSafeUser(u) : null;
}
async function listUsers() {
  if (isNeonActive()) {
    const rows = await sql`
      SELECT id, username, nama_lengkap, role, created_at
      FROM users
      ORDER BY created_at ASC
    `;
    return rows.map((r) => ({
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role,
      created_at: String(r.created_at)
    }));
  }
  return memoryUsers.map(mapSafeUser);
}
async function createUser(input) {
  const password_hash = hashPassword(input.password);
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO users (username, password_hash, nama_lengkap, role)
      VALUES (${input.username}, ${password_hash}, ${input.nama_lengkap}, ${input.role})
      RETURNING id, username, nama_lengkap, role, created_at
    `;
    const r = rows[0];
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role,
      created_at: String(r.created_at)
    };
  }
  const existing = memoryUsers.find((u) => u.username.toLowerCase() === input.username.toLowerCase());
  if (existing) {
    throw new Error("DUPLICATE_USERNAME");
  }
  const user = {
    id: nextUserId++,
    username: input.username,
    password_hash,
    nama_lengkap: input.nama_lengkap,
    role: input.role,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  memoryUsers.push(user);
  return mapSafeUser(user);
}
async function deleteUserById(id) {
  if (isNeonActive()) {
    const rows = await sql`
      DELETE FROM users WHERE id = ${id} RETURNING id
    `;
    return rows.length > 0;
  }
  const idx = memoryUsers.findIndex((u) => u.id === id);
  if (idx === -1) return false;
  memoryUsers.splice(idx, 1);
  for (const s of memorySantri) {
    if (s.wali_user_id === id) s.wali_user_id = null;
  }
  return true;
}
async function listPreviewUsers() {
  return memoryUsers.slice(0, 4).map(mapSafeUser);
}
async function listSantri(user) {
  if (isNeonActive()) {
    const isOrtu = user.role === "ortu";
    const rows = isOrtu ? await sql`
          SELECT
            s.id, s.nis, s.nama_lengkap, s.kelas, s.target_juz, s.nama_wali,
            s.no_wa_wali, s.wali_user_id, u.username AS wali_username, s.created_at,
            COUNT(st.id)::int AS total_setoran,
            COALESCE(ROUND(AVG(st.nilai_akhir), 1), 0)::float AS rata_rata_nilai,
            COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' THEN st.surah_id END)::int AS surah_lancar_count,
            COALESCE(SUM(CASE WHEN st.jenis_setoran = 'ziyadah' THEN (st.ayat_selesai - st.ayat_mulai + 1) ELSE 0 END), 0)::int AS total_ayat_ziyadah
          FROM santri s
          LEFT JOIN users u ON u.id = s.wali_user_id
          LEFT JOIN setoran_tahfidz st ON st.santri_id = s.id
          WHERE s.wali_user_id = ${user.id}
          GROUP BY s.id, u.username
          ORDER BY s.nama_lengkap ASC
        ` : await sql`
          SELECT
            s.id, s.nis, s.nama_lengkap, s.kelas, s.target_juz, s.nama_wali,
            s.no_wa_wali, s.wali_user_id, u.username AS wali_username, s.created_at,
            COUNT(st.id)::int AS total_setoran,
            COALESCE(ROUND(AVG(st.nilai_akhir), 1), 0)::float AS rata_rata_nilai,
            COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' THEN st.surah_id END)::int AS surah_lancar_count,
            COALESCE(SUM(CASE WHEN st.jenis_setoran = 'ziyadah' THEN (st.ayat_selesai - st.ayat_mulai + 1) ELSE 0 END), 0)::int AS total_ayat_ziyadah
          FROM santri s
          LEFT JOIN users u ON u.id = s.wali_user_id
          LEFT JOIN setoran_tahfidz st ON st.santri_id = s.id
          GROUP BY s.id, u.username
          ORDER BY s.nama_lengkap ASC
        `;
    return rows.map((r) => ({
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      wali_username: r.wali_username ? String(r.wali_username) : null,
      created_at: String(r.created_at),
      total_setoran: Number(r.total_setoran),
      rata_rata_nilai: Number(r.rata_rata_nilai),
      surah_lancar_count: Number(r.surah_lancar_count),
      total_ayat_ziyadah: Number(r.total_ayat_ziyadah)
    }));
  }
  const filtered = user.role === "ortu" ? memorySantri.filter((s) => s.wali_user_id === user.id) : [...memorySantri];
  return filtered.sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap)).map((s) => {
    const records = memorySetoran.filter((r) => r.santri_id === s.id);
    const avg = records.length ? Math.round(records.reduce((acc, r) => acc + r.nilai_akhir, 0) / records.length * 10) / 10 : 0;
    const lancarSurahs = new Set(records.filter((r) => r.status_lulus === "lancar").map((r) => r.surah_id));
    const ayatZiyadah = records.filter((r) => r.jenis_setoran === "ziyadah").reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);
    const wali = s.wali_user_id ? memoryUsers.find((u) => u.id === s.wali_user_id) : null;
    return {
      ...s,
      wali_username: wali?.username ?? null,
      total_setoran: records.length,
      rata_rata_nilai: avg,
      surah_lancar_count: lancarSurahs.size,
      total_ayat_ziyadah: ayatZiyadah
    };
  });
}
async function createSantri(input) {
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO santri (nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id)
      VALUES (
        ${input.nis}, ${input.nama_lengkap}, ${input.kelas}, ${input.target_juz},
        ${input.nama_wali}, ${input.no_wa_wali}, ${input.wali_user_id}
      )
      RETURNING id, nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id, created_at
    `;
    const r = rows[0];
    return {
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      created_at: String(r.created_at),
      total_setoran: 0,
      rata_rata_nilai: 0,
      surah_lancar_count: 0,
      total_ayat_ziyadah: 0
    };
  }
  if (memorySantri.some((s) => s.nis.toLowerCase() === input.nis.toLowerCase())) {
    throw new Error("DUPLICATE_NIS");
  }
  const item = {
    id: nextSantriId++,
    ...input,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  memorySantri.push(item);
  return {
    ...item,
    total_setoran: 0,
    rata_rata_nilai: 0,
    surah_lancar_count: 0,
    total_ayat_ziyadah: 0
  };
}
async function updateSantri(id, input) {
  if (isNeonActive()) {
    const rows = await sql`
      UPDATE santri
      SET
        nis = ${input.nis},
        nama_lengkap = ${input.nama_lengkap},
        kelas = ${input.kelas},
        target_juz = ${input.target_juz},
        nama_wali = ${input.nama_wali},
        no_wa_wali = ${input.no_wa_wali},
        wali_user_id = ${input.wali_user_id}
      WHERE id = ${id}
      RETURNING id, nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id, created_at
    `;
    if (!rows.length) return null;
    const r = rows[0];
    return {
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      created_at: String(r.created_at)
    };
  }
  const idx = memorySantri.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  if (memorySantri.some((s) => s.id !== id && s.nis.toLowerCase() === input.nis.toLowerCase())) {
    throw new Error("DUPLICATE_NIS");
  }
  memorySantri[idx] = { ...memorySantri[idx], ...input };
  return memorySantri[idx];
}
async function deleteSantriById(id) {
  if (isNeonActive()) {
    const rows = await sql`DELETE FROM santri WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }
  const idx = memorySantri.findIndex((s) => s.id === id);
  if (idx === -1) return false;
  memorySantri.splice(idx, 1);
  for (let i = memorySetoran.length - 1; i >= 0; i--) {
    if (memorySetoran[i].santri_id === id) memorySetoran.splice(i, 1);
  }
  return true;
}
async function listSurah(user) {
  if (isNeonActive()) {
    const rows = user.role === "ortu" ? await sql`
            SELECT
              ms.id, ms.nomor_surah, ms.nama_surah, ms.nama_arab, ms.jumlah_ayat, ms.juz,
              COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' AND s.wali_user_id = ${user.id} THEN st.santri_id END)::int AS santri_lancar_count
            FROM master_surah ms
            LEFT JOIN setoran_tahfidz st ON st.surah_id = ms.id
            LEFT JOIN santri s ON s.id = st.santri_id
            GROUP BY ms.id
            ORDER BY ms.nomor_surah ASC
          ` : await sql`
            SELECT
              ms.id, ms.nomor_surah, ms.nama_surah, ms.nama_arab, ms.jumlah_ayat, ms.juz,
              COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' THEN st.santri_id END)::int AS santri_lancar_count
            FROM master_surah ms
            LEFT JOIN setoran_tahfidz st ON st.surah_id = ms.id
            GROUP BY ms.id
            ORDER BY ms.nomor_surah ASC
          `;
    return rows.map((r) => ({
      id: Number(r.id),
      nomor_surah: Number(r.nomor_surah),
      nama_surah: String(r.nama_surah),
      nama_arab: String(r.nama_arab),
      jumlah_ayat: Number(r.jumlah_ayat),
      juz: Number(r.juz),
      santri_lancar_count: Number(r.santri_lancar_count)
    }));
  }
  const allowedSantriIds = user.role === "ortu" ? new Set(memorySantri.filter((s) => s.wali_user_id === user.id).map((s) => s.id)) : null;
  return [...memorySurah].sort((a, b) => a.nomor_surah - b.nomor_surah).map((ms) => {
    const lancarIds = new Set(
      memorySetoran.filter(
        (st) => st.surah_id === ms.id && st.status_lulus === "lancar" && (!allowedSantriIds || allowedSantriIds.has(st.santri_id))
      ).map((st) => st.santri_id)
    );
    return { ...ms, santri_lancar_count: lancarIds.size };
  });
}
async function createSurah(input) {
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO master_surah (nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz)
      VALUES (${input.nomor_surah}, ${input.nama_surah}, ${input.nama_arab}, ${input.jumlah_ayat}, ${input.juz})
      RETURNING id, nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz
    `;
    const r = rows[0];
    return {
      id: Number(r.id),
      nomor_surah: Number(r.nomor_surah),
      nama_surah: String(r.nama_surah),
      nama_arab: String(r.nama_arab),
      jumlah_ayat: Number(r.jumlah_ayat),
      juz: Number(r.juz),
      santri_lancar_count: 0
    };
  }
  if (memorySurah.some((s) => s.nomor_surah === input.nomor_surah)) {
    throw new Error("DUPLICATE_SURAH");
  }
  const surah = { id: nextSurahId++, ...input, santri_lancar_count: 0 };
  memorySurah.push(surah);
  return surah;
}
async function listSetoran(user, filters) {
  let records;
  if (isNeonActive()) {
    const isOrtu = user.role === "ortu";
    const santriId = filters.santri_id ?? null;
    const jenis = filters.jenis ?? null;
    const tanggal = filters.tanggal ?? null;
    const status = filters.status ?? null;
    const rows = await sql`
      SELECT
        st.id,
        st.santri_id,
        s.nama_lengkap AS santri_nama,
        s.nis AS santri_nis,
        s.kelas AS santri_kelas,
        s.nama_wali,
        s.no_wa_wali,
        st.guru_id,
        COALESCE(u.nama_lengkap, 'Guru Tahfidz') AS guru_nama,
        st.surah_id,
        ms.nomor_surah,
        ms.nama_surah,
        ms.nama_arab,
        ms.jumlah_ayat AS jumlah_ayat_surah,
        ms.juz,
        st.jenis_setoran,
        st.ayat_mulai,
        st.ayat_selesai,
        st.nilai_kelancaran::float AS nilai_kelancaran,
        st.nilai_tajwid::float AS nilai_tajwid,
        st.nilai_akhir::float AS nilai_akhir,
        st.status_lulus,
        st.catatan,
        st.tanggal_setoran::text AS tanggal_setoran,
        st.created_at::text AS created_at
      FROM setoran_tahfidz st
      INNER JOIN santri s ON s.id = st.santri_id
      INNER JOIN master_surah ms ON ms.id = st.surah_id
      LEFT JOIN users u ON u.id = st.guru_id
      WHERE (${isOrtu}::boolean = FALSE OR s.wali_user_id = ${user.id})
        AND (${santriId}::bigint IS NULL OR st.santri_id = ${santriId})
        AND (${jenis}::text IS NULL OR st.jenis_setoran = ${jenis})
        AND (${tanggal}::date IS NULL OR st.tanggal_setoran = ${tanggal}::date)
        AND (${status}::text IS NULL OR st.status_lulus = ${status})
      ORDER BY st.tanggal_setoran DESC, st.id DESC
    `;
    records = rows.map((r) => ({
      id: Number(r.id),
      santri_id: Number(r.santri_id),
      santri_nama: String(r.santri_nama),
      santri_nis: String(r.santri_nis),
      santri_kelas: String(r.santri_kelas),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      guru_id: r.guru_id === null ? null : Number(r.guru_id),
      guru_nama: String(r.guru_nama),
      surah_id: Number(r.surah_id),
      nomor_surah: Number(r.nomor_surah),
      nama_surah: String(r.nama_surah),
      nama_arab: String(r.nama_arab),
      jumlah_ayat_surah: Number(r.jumlah_ayat_surah),
      juz: Number(r.juz),
      jenis_setoran: r.jenis_setoran,
      ayat_mulai: Number(r.ayat_mulai),
      ayat_selesai: Number(r.ayat_selesai),
      nilai_kelancaran: Number(r.nilai_kelancaran),
      nilai_tajwid: Number(r.nilai_tajwid),
      nilai_akhir: Number(r.nilai_akhir),
      status_lulus: r.status_lulus,
      catatan: String(r.catatan ?? ""),
      tanggal_setoran: String(r.tanggal_setoran).slice(0, 10),
      created_at: String(r.created_at)
    }));
  } else {
    const allowedSantriIds = user.role === "ortu" ? new Set(memorySantri.filter((s) => s.wali_user_id === user.id).map((s) => s.id)) : null;
    records = memorySetoran.filter((r) => {
      if (allowedSantriIds && !allowedSantriIds.has(r.santri_id)) return false;
      if (filters.santri_id && r.santri_id !== filters.santri_id) return false;
      if (filters.jenis && r.jenis_setoran !== filters.jenis) return false;
      if (filters.tanggal && r.tanggal_setoran !== filters.tanggal) return false;
      if (filters.status && r.status_lulus !== filters.status) return false;
      return true;
    }).map(hydrateMemorySetoran).sort((a, b) => {
      if (a.tanggal_setoran !== b.tanggal_setoran) {
        return b.tanggal_setoran.localeCompare(a.tanggal_setoran);
      }
      return b.id - a.id;
    });
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    return records.filter(
      (r) => r.santri_nama.toLowerCase().includes(q) || r.nama_surah.toLowerCase().includes(q) || r.santri_nis.toLowerCase().includes(q) || r.catatan.toLowerCase().includes(q)
    );
  }
  return records;
}
async function createSetoran(user, input) {
  let jumlahAyat = 0;
  if (isNeonActive()) {
    const sRows = await sql`SELECT jumlah_ayat FROM master_surah WHERE id = ${input.surah_id} LIMIT 1`;
    if (!sRows.length) throw new Error("SURAH_NOT_FOUND");
    jumlahAyat = Number(sRows[0].jumlah_ayat);
    const stRows = await sql`SELECT id FROM santri WHERE id = ${input.santri_id} LIMIT 1`;
    if (!stRows.length) throw new Error("SANTRI_NOT_FOUND");
  } else {
    const surah = memorySurah.find((s) => s.id === input.surah_id);
    if (!surah) throw new Error("SURAH_NOT_FOUND");
    jumlahAyat = surah.jumlah_ayat;
    if (!memorySantri.some((s) => s.id === input.santri_id)) throw new Error("SANTRI_NOT_FOUND");
  }
  if (input.ayat_selesai > jumlahAyat) {
    throw new Error(`AYAT_EXCEEDS:${jumlahAyat}`);
  }
  const { nilai_akhir, status_lulus } = calculateScore(input.nilai_kelancaran, input.nilai_tajwid);
  if (isNeonActive()) {
    const inserted = await sql`
      INSERT INTO setoran_tahfidz (
        santri_id, guru_id, surah_id, jenis_setoran, ayat_mulai, ayat_selesai,
        nilai_kelancaran, nilai_tajwid, nilai_akhir, status_lulus, catatan, tanggal_setoran
      ) VALUES (
        ${input.santri_id}, ${user.id}, ${input.surah_id}, ${input.jenis_setoran},
        ${input.ayat_mulai}, ${input.ayat_selesai}, ${input.nilai_kelancaran}, ${input.nilai_tajwid},
        ${nilai_akhir}, ${status_lulus}, ${input.catatan}, ${input.tanggal_setoran}::date
      )
      RETURNING id
    `;
    const newId = Number(inserted[0].id);
    const all = await listSetoran(user, { santri_id: input.santri_id });
    const found = all.find((r) => r.id === newId);
    if (found) return found;
    throw new Error("CREATE_FAILED");
  }
  const row = {
    id: nextSetoranId++,
    santri_id: input.santri_id,
    guru_id: user.id,
    surah_id: input.surah_id,
    jenis_setoran: input.jenis_setoran,
    ayat_mulai: input.ayat_mulai,
    ayat_selesai: input.ayat_selesai,
    nilai_kelancaran: input.nilai_kelancaran,
    nilai_tajwid: input.nilai_tajwid,
    nilai_akhir,
    status_lulus,
    catatan: input.catatan,
    tanggal_setoran: input.tanggal_setoran,
    created_at: (/* @__PURE__ */ new Date()).toISOString()
  };
  memorySetoran.unshift(row);
  return hydrateMemorySetoran(row);
}
async function deleteSetoranById(id) {
  if (isNeonActive()) {
    const rows = await sql`DELETE FROM setoran_tahfidz WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }
  const idx = memorySetoran.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  memorySetoran.splice(idx, 1);
  return true;
}
async function getStats(user) {
  const [santriList, setoranList] = await Promise.all([
    listSantri(user),
    listSetoran(user, {})
  ]);
  const now = /* @__PURE__ */ new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const total_setoran = setoranList.length;
  const total_setoran_bulan_ini = setoranList.filter(
    (r) => r.tanggal_setoran.startsWith(currentMonthPrefix)
  ).length;
  const rata_rata_nilai = total_setoran > 0 ? Math.round(setoranList.reduce((acc, r) => acc + r.nilai_akhir, 0) / total_setoran * 10) / 10 : 0;
  const total_lancar = setoranList.filter((r) => r.status_lulus === "lancar").length;
  const total_ulang = setoranList.filter((r) => r.status_lulus === "ulang").length;
  const persen_lancar = total_setoran > 0 ? Math.round(total_lancar / total_setoran * 100) : 0;
  const total_ziyadah = setoranList.filter((r) => r.jenis_setoran === "ziyadah").length;
  const total_murajaah = setoranList.filter((r) => r.jenis_setoran === "murajaah").length;
  const total_ayat_ziyadah = setoranList.filter((r) => r.jenis_setoran === "ziyadah").reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);
  const progress_santri = santriList.map((s) => {
    const sRows = setoranList.filter((r) => r.santri_id === s.id);
    const ayatZiyadah = sRows.filter((r) => r.jenis_setoran === "ziyadah").reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);
    const surahLancar = new Set(sRows.filter((r) => r.status_lulus === "lancar").map((r) => r.surah_id)).size;
    const avgScore = sRows.length ? Math.round(sRows.reduce((acc, r) => acc + r.nilai_akhir, 0) / sRows.length * 10) / 10 : 0;
    const estimasi_juz = Math.round(ayatZiyadah / TOTAL_AYAT_JUZ_30 * 100) / 100;
    const targetAyat = s.target_juz * TOTAL_AYAT_JUZ_30;
    const persen_target = Math.min(100, Math.round(ayatZiyadah / Math.max(1, targetAyat) * 100));
    return {
      santri_id: s.id,
      nis: s.nis,
      nama_lengkap: s.nama_lengkap,
      kelas: s.kelas,
      target_juz: s.target_juz,
      total_setoran: sRows.length,
      total_ayat_ziyadah: ayatZiyadah,
      surah_lancar_count: surahLancar,
      rata_rata_nilai: avgScore,
      estimasi_juz,
      persen_target
    };
  }).sort((a, b) => b.rata_rata_nilai - a.rata_rata_nilai || b.total_setoran - a.total_setoran);
  return {
    total_setoran,
    total_setoran_bulan_ini,
    rata_rata_nilai,
    total_santri: santriList.length,
    total_lancar,
    total_ulang,
    persen_lancar,
    total_ziyadah,
    total_murajaah,
    total_ayat_ziyadah,
    progress_santri,
    tren_mingguan: buildWeeklyTrend(setoranList)
  };
}

// server/app.ts
var isProduction = process.env.NODE_ENV === "production";
var loginSchema = z.object({
  username: z.string().trim().min(2).max(60),
  password: z.string().min(1).max(128)
});
var createUserSchema = z.object({
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, underscore, atau strip."),
  password: z.string().min(8, "Password minimal 8 karakter.").max(128),
  nama_lengkap: z.string().trim().min(2).max(120),
  role: z.enum(["admin", "guru", "kepsek", "ortu"])
});
var santriSchema = z.object({
  nis: z.string().trim().min(3).max(30),
  nama_lengkap: z.string().trim().min(2).max(120),
  kelas: z.enum(["Pra-Iqro'", "Iqro' 1\u20133", "Iqro' 4\u20136 & Tahfidz"]),
  target_juz: z.coerce.number().min(0.5).max(30),
  nama_wali: z.string().trim().min(2).max(120),
  no_wa_wali: z.string().trim().regex(/^[0-9+\-\s]{8,25}$/, "Format nomor WhatsApp tidak valid."),
  wali_user_id: z.union([z.coerce.number().int().positive(), z.null()]).optional().default(null)
});
var surahSchema = z.object({
  nomor_surah: z.coerce.number().int().min(1).max(114),
  nama_surah: z.string().trim().min(2).max(80),
  nama_arab: z.string().trim().max(80).optional().default(""),
  jumlah_ayat: z.coerce.number().int().min(1).max(286),
  juz: z.coerce.number().int().min(1).max(30)
});
var setoranSchema = z.object({
  santri_id: z.coerce.number().int().positive(),
  surah_id: z.coerce.number().int().positive(),
  jenis_setoran: z.enum(["ziyadah", "murajaah"]),
  ayat_mulai: z.coerce.number().int().min(1),
  ayat_selesai: z.coerce.number().int().min(1),
  nilai_kelancaran: z.coerce.number().min(0).max(100),
  nilai_tajwid: z.coerce.number().min(0).max(100),
  catatan: z.string().trim().max(500).optional().default(""),
  tanggal_setoran: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
}).refine((d) => d.ayat_selesai >= d.ayat_mulai, {
  message: "Ayat selesai harus lebih besar atau sama dengan ayat mulai.",
  path: ["ayat_selesai"]
});
function parseNumericId(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}
function csvSafeCell(value) {
  const raw = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
function sanitizePhoneNumber(raw) {
  return raw.replace(/[^0-9]/g, "");
}
function createApiApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.get("/api/config/mode", async (_req, res) => {
    const neonActive = isNeonActive();
    let needsSetup = false;
    let dbError = false;
    if (neonActive) {
      try {
        await ensureNeonSchema();
        const userCount = await getNeonUserCount();
        needsSetup = userCount === 0;
      } catch (err) {
        console.error("Database initialization check error:", err);
        dbError = true;
      }
    }
    const previewAccounts = !neonActive && !isProduction ? await listPreviewUsers() : [];
    res.json({
      mode: neonActive ? "neon" : "preview",
      needs_setup: needsSetup,
      db_error: dbError,
      preview_enabled: !neonActive && !isProduction,
      preview_accounts: previewAccounts
    });
  });
  app.use("/api", async (req, res, next) => {
    if (!isNeonActive() || req.path === "/config/mode" || req.path === "/auth/logout") {
      next();
      return;
    }
    try {
      await ensureNeonSchema();
      next();
    } catch (err) {
      console.error("Schema check middleware error:", err);
      res.status(503).json({
        error: "Database Neon belum dapat dihubungi. Periksa kembali DATABASE_URL di pengaturan environment."
      });
    }
  });
  app.post("/api/auth/setup", async (req, res) => {
    if (!isNeonActive()) {
      res.status(400).json({ error: "Setup awal hanya digunakan saat database Neon sudah terhubung." });
      return;
    }
    const setupSchema = z.object({
      username: z.string().trim().min(3, "Username minimal 3 karakter.").max(60).regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, underscore, atau strip."),
      password: z.string().min(8, "Password minimal 8 karakter.").max(128),
      nama_lengkap: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(120),
      include_sample_data: z.boolean().optional().default(true)
    });
    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data setup tidak valid." });
      return;
    }
    try {
      const adminUser = await bootstrapFirstAdmin(parsed.data);
      const token = await createSessionToken(adminUser);
      res.status(201).json({ token, user: adminUser });
    } catch (err) {
      const msg = err?.message;
      if (msg === "ALREADY_INITIALIZED") {
        res.status(409).json({ error: "Akun admin sudah dibuat sebelumnya. Silakan login." });
        return;
      }
      console.error("Setup error:", err);
      res.status(500).json({ error: "Gagal menyiapkan database Neon. Periksa kembali koneksi DATABASE_URL." });
    }
  });
  app.post("/api/auth/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Masukkan username dan password dengan benar." });
      return;
    }
    try {
      if (isNeonActive()) {
        const userCount = await getNeonUserCount();
        if (userCount === 0) {
          res.status(409).json({
            error: "Database sudah siap tetapi belum memiliki akun. Silakan buat akun Admin pertama terlebih dahulu."
          });
          return;
        }
      }
      const user = await findUserByUsername(parsed.data.username);
      if (user && user.password_hash === "REPLACE_WITH_SCRYPT_HASH") {
        res.status(401).json({
          error: "Hash password akun ini masih placeholder dari seed.sql. Buat hash dengan scripts/hash-password.mjs atau hapus baris dummy di tabel users."
        });
        return;
      }
      if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
        res.status(401).json({ error: "Username atau password tidak sesuai." });
        return;
      }
      const safeUser = {
        id: user.id,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        created_at: user.created_at
      };
      const token = await createSessionToken(safeUser);
      res.json({ token, user: safeUser });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Gagal memproses login. Silakan coba beberapa saat lagi." });
    }
  });
  app.post("/api/auth/preview-session", async (req, res) => {
    if (isNeonActive() || isProduction) {
      res.status(403).json({ error: "Akses preview tidak tersedia di lingkungan aktif." });
      return;
    }
    const roleSchema = z.object({ role: z.enum(["admin", "guru", "kepsek", "ortu"]) });
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Peran tidak valid." });
      return;
    }
    try {
      const accounts = await listPreviewUsers();
      const target = accounts.find((a) => a.role === parsed.data.role);
      if (!target) {
        res.status(404).json({ error: "Akun peran tidak ditemukan." });
        return;
      }
      const token = await createSessionToken(target);
      res.json({ token, user: target });
    } catch (err) {
      console.error("Preview session error:", err);
      res.status(500).json({ error: "Gagal menyiapkan sesi." });
    }
  });
  app.post("/api/auth/logout", async (req, res) => {
    try {
      await revokeSessionToken(extractBearerToken(req) ?? void 0);
    } catch (err) {
      console.error("Logout revoke error:", err);
    }
    res.json({ ok: true });
  });
  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await findUserById(req.user.id);
      if (!user) {
        res.status(401).json({ error: "Akun tidak ditemukan." });
        return;
      }
      res.json({ user });
    } catch (err) {
      console.error("Me error:", err);
      res.status(500).json({ error: "Gagal memuat profil." });
    }
  });
  app.get("/api/users", requireAuth, requireRoles(["admin"]), async (_req, res) => {
    try {
      const users = await listUsers();
      res.json({ data: users });
    } catch (err) {
      console.error("List users error:", err);
      res.status(500).json({ error: "Gagal memuat daftar pengguna." });
    }
  });
  app.post("/api/users", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data pengguna tidak valid." });
      return;
    }
    try {
      const created = await createUser(parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const code = err?.code;
      const msg = err?.message;
      if (code === "23505" || msg === "DUPLICATE_USERNAME") {
        res.status(409).json({ error: "Username sudah digunakan. Pilih username lain." });
        return;
      }
      console.error("Create user error:", err);
      res.status(500).json({ error: "Gagal menambahkan pengguna." });
    }
  });
  app.delete("/api/users/:id", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "ID pengguna tidak valid." });
      return;
    }
    if (id === req.user.id) {
      res.status(400).json({ error: "Anda tidak dapat menghapus akun yang sedang digunakan." });
      return;
    }
    try {
      const deleted = await deleteUserById(id);
      if (!deleted) {
        res.status(404).json({ error: "Pengguna tidak ditemukan." });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error("Delete user error:", err);
      res.status(500).json({ error: "Gagal menghapus pengguna." });
    }
  });
  app.get("/api/santri", requireAuth, async (req, res) => {
    try {
      const data = await listSantri(req.user);
      res.json({ data });
    } catch (err) {
      console.error("List santri error:", err);
      res.status(500).json({ error: "Gagal memuat data santri." });
    }
  });
  app.post("/api/santri", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const parsed = santriSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data santri tidak valid." });
      return;
    }
    try {
      const created = await createSantri({
        ...parsed.data,
        no_wa_wali: sanitizePhoneNumber(parsed.data.no_wa_wali),
        wali_user_id: parsed.data.wali_user_id ?? null
      });
      res.status(201).json({ data: created });
    } catch (err) {
      const code = err?.code;
      const msg = err?.message;
      if (code === "23505" || msg === "DUPLICATE_NIS") {
        res.status(409).json({ error: "NIS santri sudah terdaftar." });
        return;
      }
      console.error("Create santri error:", err);
      res.status(500).json({ error: "Gagal menambahkan santri." });
    }
  });
  app.put("/api/santri/:id", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "ID santri tidak valid." });
      return;
    }
    const parsed = santriSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data santri tidak valid." });
      return;
    }
    try {
      const updated = await updateSantri(id, {
        ...parsed.data,
        no_wa_wali: sanitizePhoneNumber(parsed.data.no_wa_wali),
        wali_user_id: parsed.data.wali_user_id ?? null
      });
      if (!updated) {
        res.status(404).json({ error: "Santri tidak ditemukan." });
        return;
      }
      res.json({ data: updated });
    } catch (err) {
      const code = err?.code;
      const msg = err?.message;
      if (code === "23505" || msg === "DUPLICATE_NIS") {
        res.status(409).json({ error: "NIS santri sudah terdaftar." });
        return;
      }
      console.error("Update santri error:", err);
      res.status(500).json({ error: "Gagal memperbarui data santri." });
    }
  });
  app.delete("/api/santri/:id", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "ID santri tidak valid." });
      return;
    }
    try {
      const deleted = await deleteSantriById(id);
      if (!deleted) {
        res.status(404).json({ error: "Santri tidak ditemukan." });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error("Delete santri error:", err);
      res.status(500).json({ error: "Gagal menghapus data santri." });
    }
  });
  app.get("/api/surah", requireAuth, async (req, res) => {
    try {
      const data = await listSurah(req.user);
      res.json({ data });
    } catch (err) {
      console.error("List surah error:", err);
      res.status(500).json({ error: "Gagal memuat master surat." });
    }
  });
  app.post("/api/surah", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const parsed = surahSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data surat tidak valid." });
      return;
    }
    try {
      const created = await createSurah(parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const code = err?.code;
      const msg = err?.message;
      if (code === "23505" || msg === "DUPLICATE_SURAH") {
        res.status(409).json({ error: "Nomor surat sudah ada dalam daftar." });
        return;
      }
      console.error("Create surah error:", err);
      res.status(500).json({ error: "Gagal menambahkan surat." });
    }
  });
  app.get("/api/setoran", requireAuth, async (req, res) => {
    try {
      const rawSantri = req.query.santri_id;
      const rawJenis = req.query.jenis;
      const rawTanggal = req.query.tanggal;
      const rawStatus = req.query.status;
      const rawSearch = req.query.search;
      const filters = {};
      if (typeof rawSantri === "string" && rawSantri.trim() !== "") {
        const parsedId = parseNumericId(rawSantri);
        if (!parsedId) {
          res.status(400).json({ error: "Filter santri_id tidak valid." });
          return;
        }
        filters.santri_id = parsedId;
      }
      if (rawJenis === "ziyadah" || rawJenis === "murajaah") {
        filters.jenis = rawJenis;
      }
      if (rawStatus === "lancar" || rawStatus === "ulang") {
        filters.status = rawStatus;
      }
      if (typeof rawTanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawTanggal)) {
        filters.tanggal = rawTanggal;
      }
      if (typeof rawSearch === "string" && rawSearch.trim()) {
        filters.search = rawSearch.trim().slice(0, 100);
      }
      const data = await listSetoran(req.user, filters);
      res.json({ data });
    } catch (err) {
      console.error("List setoran error:", err);
      res.status(500).json({ error: "Gagal memuat riwayat setoran." });
    }
  });
  app.post("/api/setoran", requireAuth, requireRoles(["admin", "guru"]), async (req, res) => {
    const parsed = setoranSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Data setoran tidak valid." });
      return;
    }
    try {
      const created = await createSetoran(req.user, parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const msg = err?.message || "";
      if (msg === "SURAH_NOT_FOUND") {
        res.status(404).json({ error: "Surat tidak ditemukan." });
        return;
      }
      if (msg === "SANTRI_NOT_FOUND") {
        res.status(404).json({ error: "Santri tidak ditemukan." });
        return;
      }
      if (msg.startsWith("AYAT_EXCEEDS:")) {
        const max = msg.split(":")[1];
        res.status(400).json({ error: `Ayat selesai melebihi jumlah ayat surat ini (maks. ${max}).` });
        return;
      }
      console.error("Create setoran error:", err);
      res.status(500).json({ error: "Gagal menyimpan setoran tahfidz." });
    }
  });
  app.delete("/api/setoran/:id", requireAuth, requireRoles(["admin"]), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: "ID setoran tidak valid." });
      return;
    }
    try {
      const deleted = await deleteSetoranById(id);
      if (!deleted) {
        res.status(404).json({ error: "Data setoran tidak ditemukan." });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error("Delete setoran error:", err);
      res.status(500).json({ error: "Gagal menghapus setoran." });
    }
  });
  app.get("/api/stats", requireAuth, async (req, res) => {
    try {
      const stats = await getStats(req.user);
      res.json({ data: stats });
    } catch (err) {
      console.error("Stats error:", err);
      res.status(500).json({ error: "Gagal memuat statistik tahfidz." });
    }
  });
  app.get("/api/export/csv", requireAuth, requireRoles(["admin", "kepsek"]), async (req, res) => {
    try {
      const rows = await listSetoran(req.user, {});
      const header = [
        "Tanggal",
        "NIS",
        "Nama Santri",
        "Kelas",
        "Surat",
        "Juz",
        "Ayat Mulai",
        "Ayat Selesai",
        "Jenis Setoran",
        "Nilai Kelancaran",
        "Nilai Tajwid",
        "Nilai Akhir",
        "Status",
        "Guru Penyimak",
        "Catatan"
      ];
      const csvLines = [
        header.map(csvSafeCell).join(","),
        ...rows.map(
          (r) => [
            r.tanggal_setoran,
            r.santri_nis,
            r.santri_nama,
            r.santri_kelas,
            r.nama_surah,
            r.juz,
            r.ayat_mulai,
            r.ayat_selesai,
            r.jenis_setoran === "ziyadah" ? "Ziyadah" : "Muraja'ah",
            r.nilai_kelancaran,
            r.nilai_tajwid,
            r.nilai_akhir,
            r.status_lulus === "lancar" ? "Lancar" : "Ulang",
            r.guru_nama,
            r.catatan
          ].map(csvSafeCell).join(",")
        )
      ];
      const filename = `rekap-tahfidz-tpq-ulul-albab-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(`\uFEFF${csvLines.join("\n")}`);
    } catch (err) {
      console.error("Export CSV error:", err);
      res.status(500).json({ error: "Gagal mengekspor data CSV." });
    }
  });
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Endpoint API tidak ditemukan." });
  });
  return app;
}
export {
  createApiApp
};
