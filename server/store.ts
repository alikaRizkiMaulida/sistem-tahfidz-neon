import crypto from 'node:crypto';
import { isDatabaseConfigured, sql } from '../lib/db.js';
import { hashPassword } from './auth.ts';
import { ensureNeonSchema } from './bootstrap.ts';
import type {
  JenisSetoran,
  KelasSantri,
  SafeUser,
  SantriRecord,
  SetoranFilters,
  SetoranRecord,
  StatsResponse,
  StatusLulus,
  StoredUser,
  SurahRecord,
  UserRole,
} from './types.ts';

// -----------------------------------------------------------------------------
// Helper tanggal & perhitungan nilai server-side
// -----------------------------------------------------------------------------
function isoDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function calculateScore(kelancaran: number, tajwid: number): {
  nilai_akhir: number;
  status_lulus: StatusLulus;
} {
  const raw = (kelancaran + tajwid) / 2;
  const nilai_akhir = Math.round(raw * 100) / 100;
  const status_lulus: StatusLulus = nilai_akhir >= 75 ? 'lancar' : 'ulang';
  return { nilai_akhir, status_lulus };
}

export function isNeonActive(): boolean {
  return isDatabaseConfigured();
}

// -----------------------------------------------------------------------------
// In-memory store untuk mode preview (aktif HANYA ketika DATABASE_URL belum diisi)
// Menggunakan data identik dengan seed.sql tanpa password plaintext hardcoded.
// -----------------------------------------------------------------------------
interface MemorySantri {
  id: number;
  nis: string;
  nama_lengkap: string;
  kelas: KelasSantri;
  target_juz: number;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
  created_at: string;
}

interface MemorySetoran {
  id: number;
  santri_id: number;
  guru_id: number | null;
  surah_id: number;
  jenis_setoran: JenisSetoran;
  ayat_mulai: number;
  ayat_selesai: number;
  nilai_kelancaran: number;
  nilai_tajwid: number;
  nilai_akhir: number;
  status_lulus: StatusLulus;
  catatan: string;
  tanggal_setoran: string;
  created_at: string;
}

const nowIso = new Date().toISOString();

// Password awal preview memakai nilai acak runtime (tidak pernah hardcoded di source code).
// Pengguna di mode preview menggunakan tombol pemilihan peran (hanya aktif saat DATABASE_URL kosong & non-prod)
// atau membuat akun baru melalui panel Admin.
function randomUnusableHash(): string {
  return hashPassword(crypto.randomBytes(24).toString('hex'));
}

const memoryUsers: StoredUser[] = [
  { id: 1, username: 'admin', password_hash: randomUnusableHash(), nama_lengkap: 'H. Abdul Karim', role: 'admin', created_at: nowIso },
  { id: 2, username: 'guru_ahmad', password_hash: randomUnusableHash(), nama_lengkap: 'Ustadz Ahmad Fauzi', role: 'guru', created_at: nowIso },
  { id: 3, username: 'kepsek_hidayat', password_hash: randomUnusableHash(), nama_lengkap: 'Ustadz Rahmat Hidayat', role: 'kepsek', created_at: nowIso },
  { id: 4, username: 'ortu_aisyah', password_hash: randomUnusableHash(), nama_lengkap: 'Bapak Hendra Wijaya', role: 'ortu', created_at: nowIso },
];

const memorySurah: SurahRecord[] = [
  { id: 1, nomor_surah: 1, nama_surah: 'Al-Fatihah', nama_arab: 'الفاتحة', jumlah_ayat: 7, juz: 1 },
  { id: 2, nomor_surah: 78, nama_surah: "An-Naba'", nama_arab: 'النبأ', jumlah_ayat: 40, juz: 30 },
  { id: 3, nomor_surah: 79, nama_surah: "An-Nazi'at", nama_arab: 'النازعات', jumlah_ayat: 46, juz: 30 },
  { id: 4, nomor_surah: 80, nama_surah: "'Abasa", nama_arab: 'عبس', jumlah_ayat: 42, juz: 30 },
  { id: 5, nomor_surah: 81, nama_surah: 'At-Takwir', nama_arab: 'التكوير', jumlah_ayat: 29, juz: 30 },
  { id: 6, nomor_surah: 82, nama_surah: 'Al-Infitar', nama_arab: 'الانفطار', jumlah_ayat: 19, juz: 30 },
  { id: 7, nomor_surah: 83, nama_surah: 'Al-Mutaffifin', nama_arab: 'المطففين', jumlah_ayat: 36, juz: 30 },
  { id: 8, nomor_surah: 84, nama_surah: 'Al-Insyiqaq', nama_arab: 'الانشقاق', jumlah_ayat: 25, juz: 30 },
  { id: 9, nomor_surah: 85, nama_surah: 'Al-Buruj', nama_arab: 'البروج', jumlah_ayat: 22, juz: 30 },
  { id: 10, nomor_surah: 86, nama_surah: 'At-Tariq', nama_arab: 'الطارق', jumlah_ayat: 17, juz: 30 },
  { id: 11, nomor_surah: 87, nama_surah: "Al-A'la", nama_arab: 'الأعلى', jumlah_ayat: 19, juz: 30 },
  { id: 12, nomor_surah: 88, nama_surah: 'Al-Gasyiyah', nama_arab: 'الغاشية', jumlah_ayat: 26, juz: 30 },
  { id: 13, nomor_surah: 89, nama_surah: 'Al-Fajr', nama_arab: 'الفجر', jumlah_ayat: 30, juz: 30 },
  { id: 14, nomor_surah: 90, nama_surah: 'Al-Balad', nama_arab: 'البلد', jumlah_ayat: 20, juz: 30 },
  { id: 15, nomor_surah: 91, nama_surah: 'Asy-Syams', nama_arab: 'الشمس', jumlah_ayat: 15, juz: 30 },
  { id: 16, nomor_surah: 92, nama_surah: 'Al-Lail', nama_arab: 'الليل', jumlah_ayat: 21, juz: 30 },
  { id: 17, nomor_surah: 93, nama_surah: 'Ad-Duha', nama_arab: 'الضحى', jumlah_ayat: 11, juz: 30 },
  { id: 18, nomor_surah: 94, nama_surah: 'Asy-Syarh', nama_arab: 'الشرح', jumlah_ayat: 8, juz: 30 },
  { id: 19, nomor_surah: 95, nama_surah: 'At-Tin', nama_arab: 'التين', jumlah_ayat: 8, juz: 30 },
  { id: 20, nomor_surah: 96, nama_surah: "Al-'Alaq", nama_arab: 'العلق', jumlah_ayat: 19, juz: 30 },
  { id: 21, nomor_surah: 97, nama_surah: 'Al-Qadr', nama_arab: 'القدر', jumlah_ayat: 5, juz: 30 },
  { id: 22, nomor_surah: 98, nama_surah: 'Al-Bayyinah', nama_arab: 'البينة', jumlah_ayat: 8, juz: 30 },
  { id: 23, nomor_surah: 99, nama_surah: 'Az-Zalzalah', nama_arab: 'الزلزلة', jumlah_ayat: 8, juz: 30 },
  { id: 24, nomor_surah: 100, nama_surah: "Al-'Adiyat", nama_arab: 'العاديات', jumlah_ayat: 11, juz: 30 },
  { id: 25, nomor_surah: 101, nama_surah: "Al-Qari'ah", nama_arab: 'القارعة', jumlah_ayat: 11, juz: 30 },
  { id: 26, nomor_surah: 102, nama_surah: 'At-Takasur', nama_arab: 'التكاثر', jumlah_ayat: 8, juz: 30 },
  { id: 27, nomor_surah: 103, nama_surah: "Al-'Asr", nama_arab: 'العصر', jumlah_ayat: 3, juz: 30 },
  { id: 28, nomor_surah: 104, nama_surah: 'Al-Humazah', nama_arab: 'الهمزة', jumlah_ayat: 9, juz: 30 },
  { id: 29, nomor_surah: 105, nama_surah: 'Al-Fil', nama_arab: 'الفيل', jumlah_ayat: 5, juz: 30 },
  { id: 30, nomor_surah: 106, nama_surah: 'Quraisy', nama_arab: 'قريش', jumlah_ayat: 4, juz: 30 },
  { id: 31, nomor_surah: 107, nama_surah: "Al-Ma'un", nama_arab: 'الماعون', jumlah_ayat: 7, juz: 30 },
  { id: 32, nomor_surah: 108, nama_surah: 'Al-Kausar', nama_arab: 'الكوثر', jumlah_ayat: 3, juz: 30 },
  { id: 33, nomor_surah: 109, nama_surah: 'Al-Kafirun', nama_arab: 'الكافرون', jumlah_ayat: 6, juz: 30 },
  { id: 34, nomor_surah: 110, nama_surah: 'An-Nasr', nama_arab: 'النصر', jumlah_ayat: 3, juz: 30 },
  { id: 35, nomor_surah: 111, nama_surah: 'Al-Lahab', nama_arab: 'المسد', jumlah_ayat: 5, juz: 30 },
  { id: 36, nomor_surah: 112, nama_surah: 'Al-Ikhlas', nama_arab: 'الإخلاص', jumlah_ayat: 4, juz: 30 },
  { id: 37, nomor_surah: 113, nama_surah: 'Al-Falaq', nama_arab: 'الفلق', jumlah_ayat: 5, juz: 30 },
  { id: 38, nomor_surah: 114, nama_surah: 'An-Nas', nama_arab: 'الناس', jumlah_ayat: 6, juz: 30 },
];

const memorySantri: MemorySantri[] = [
  { id: 1, nis: 'TPQ-2025-001', nama_lengkap: 'Aisyah Putri Ramadhani', kelas: "Iqro' 4–6 & Tahfidz", target_juz: 1.0, nama_wali: 'Bapak Hendra Wijaya', no_wa_wali: '6281234567801', wali_user_id: 4, created_at: nowIso },
  { id: 2, nis: 'TPQ-2025-002', nama_lengkap: 'Muhammad Rizky Pratama', kelas: "Iqro' 4–6 & Tahfidz", target_juz: 1.5, nama_wali: 'Ibu Dewi Lestari', no_wa_wali: '6281234567802', wali_user_id: null, created_at: nowIso },
  { id: 3, nis: 'TPQ-2025-003', nama_lengkap: 'Nabila Azzahra', kelas: "Iqro' 1–3", target_juz: 1.0, nama_wali: 'Bapak Dedi Kurniawan', no_wa_wali: '6281234567803', wali_user_id: null, created_at: nowIso },
  { id: 4, nis: 'TPQ-2025-004', nama_lengkap: 'Fajar Sidik Maulana', kelas: "Iqro' 4–6 & Tahfidz", target_juz: 1.0, nama_wali: 'Bapak Agus Salim', no_wa_wali: '6281234567804', wali_user_id: null, created_at: nowIso },
  { id: 5, nis: 'TPQ-2025-005', nama_lengkap: 'Siti Khadijah', kelas: "Pra-Iqro'", target_juz: 0.5, nama_wali: 'Ibu Rina Marlina', no_wa_wali: '6281234567805', wali_user_id: null, created_at: nowIso },
  { id: 6, nis: 'TPQ-2025-006', nama_lengkap: 'Zaidan Al-Farizi', kelas: "Iqro' 1–3", target_juz: 1.0, nama_wali: 'Bapak Wahyu Saputra', no_wa_wali: '6281234567806', wali_user_id: null, created_at: nowIso },
];

const memorySetoran: MemorySetoran[] = [
  { id: 1, santri_id: 1, guru_id: 2, surah_id: 2, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 15, nilai_kelancaran: 92, nilai_tajwid: 90, nilai_akhir: 91, status_lulus: 'lancar', catatan: 'Makharijul huruf sangat jelas, irama tartil terjaga.', tanggal_setoran: isoDateDaysAgo(1), created_at: nowIso },
  { id: 2, santri_id: 1, guru_id: 2, surah_id: 36, jenis_setoran: 'murajaah', ayat_mulai: 1, ayat_selesai: 4, nilai_kelancaran: 96, nilai_tajwid: 94, nilai_akhir: 95, status_lulus: 'lancar', catatan: 'Sangat lancar dan konsisten tanpa berhenti.', tanggal_setoran: isoDateDaysAgo(4), created_at: nowIso },
  { id: 3, santri_id: 1, guru_id: 2, surah_id: 17, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 11, nilai_kelancaran: 88, nilai_tajwid: 86, nilai_akhir: 87, status_lulus: 'lancar', catatan: 'Perhatikan panjang mad asli pada ayat 3 dan 6.', tanggal_setoran: isoDateDaysAgo(7), created_at: nowIso },
  { id: 4, santri_id: 2, guru_id: 2, surah_id: 3, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 18, nilai_kelancaran: 84, nilai_tajwid: 82, nilai_akhir: 83, status_lulus: 'lancar', catatan: 'Bagus, tinggal perkuat bacaan ghunnah di ayat 11.', tanggal_setoran: isoDateDaysAgo(0), created_at: nowIso },
  { id: 5, santri_id: 2, guru_id: 2, surah_id: 2, jenis_setoran: 'murajaah', ayat_mulai: 1, ayat_selesai: 20, nilai_kelancaran: 72, nilai_tajwid: 68, nilai_akhir: 70, status_lulus: 'ulang', catatan: 'Masih terbata-bata di ayat 12–16, mohon diulang di rumah bersama orang tua.', tanggal_setoran: isoDateDaysAgo(3), created_at: nowIso },
  { id: 6, santri_id: 3, guru_id: 2, surah_id: 29, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 5, nilai_kelancaran: 90, nilai_tajwid: 88, nilai_akhir: 89, status_lulus: 'lancar', catatan: 'Hafalan mantap, suara lantang dan percaya diri.', tanggal_setoran: isoDateDaysAgo(1), created_at: nowIso },
  { id: 7, santri_id: 3, guru_id: 2, surah_id: 27, jenis_setoran: 'murajaah', ayat_mulai: 1, ayat_selesai: 3, nilai_kelancaran: 94, nilai_tajwid: 92, nilai_akhir: 93, status_lulus: 'lancar', catatan: 'Sangat baik, tajwid qalqalah sudah tepat.', tanggal_setoran: isoDateDaysAgo(5), created_at: nowIso },
  { id: 8, santri_id: 4, guru_id: 2, surah_id: 4, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 16, nilai_kelancaran: 70, nilai_tajwid: 74, nilai_akhir: 72, status_lulus: 'ulang', catatan: 'Perlu melatih transisi ayat 9–14 agar tidak tertukar.', tanggal_setoran: isoDateDaysAgo(2), created_at: nowIso },
  { id: 9, santri_id: 4, guru_id: 2, surah_id: 18, jenis_setoran: 'murajaah', ayat_mulai: 1, ayat_selesai: 8, nilai_kelancaran: 86, nilai_tajwid: 84, nilai_akhir: 85, status_lulus: 'lancar', catatan: 'Sudah jauh lebih lancar dibanding pekan lalu.', tanggal_setoran: isoDateDaysAgo(6), created_at: nowIso },
  { id: 10, santri_id: 5, guru_id: 2, surah_id: 1, jenis_setoran: 'murajaah', ayat_mulai: 1, ayat_selesai: 7, nilai_kelancaran: 88, nilai_tajwid: 85, nilai_akhir: 86.5, status_lulus: 'lancar', catatan: 'Al-Fatihah sudah sangat baik, perhatikan tasydid pada ayat 7.', tanggal_setoran: isoDateDaysAgo(0), created_at: nowIso },
  { id: 11, santri_id: 6, guru_id: 2, surah_id: 37, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 5, nilai_kelancaran: 80, nilai_tajwid: 78, nilai_akhir: 79, status_lulus: 'lancar', catatan: 'Makhraj huruf ain dan qaf sudah cukup baik.', tanggal_setoran: isoDateDaysAgo(2), created_at: nowIso },
  { id: 12, santri_id: 6, guru_id: 2, surah_id: 38, jenis_setoran: 'ziyadah', ayat_mulai: 1, ayat_selesai: 6, nilai_kelancaran: 74, nilai_tajwid: 66, nilai_akhir: 70, status_lulus: 'ulang', catatan: 'Perbaiki dengung pada huruf nun bertasydid dan ulangi besok pagi.', tanggal_setoran: isoDateDaysAgo(8), created_at: nowIso },
];

let nextUserId = 5;
let nextSantriId = 7;
let nextSurahId = 39;
let nextSetoranId = 13;

// Estimasi total ayat dalam 1 juz (Juz 30 = 564 ayat)
const TOTAL_AYAT_JUZ_30 = 564;

function mapSafeUser(u: StoredUser): SafeUser {
  return {
    id: Number(u.id),
    username: u.username,
    nama_lengkap: u.nama_lengkap,
    role: u.role,
    created_at: String(u.created_at),
  };
}

function hydrateMemorySetoran(row: MemorySetoran): SetoranRecord {
  const santri = memorySantri.find((s) => s.id === row.santri_id);
  const guru = memoryUsers.find((u) => u.id === row.guru_id);
  const surah = memorySurah.find((s) => s.id === row.surah_id);
  return {
    id: row.id,
    santri_id: row.santri_id,
    santri_nama: santri?.nama_lengkap || 'Santri',
    santri_nis: santri?.nis || '-',
    santri_kelas: santri?.kelas || '-',
    nama_wali: santri?.nama_wali || '-',
    no_wa_wali: santri?.no_wa_wali || '',
    guru_id: row.guru_id,
    guru_nama: guru?.nama_lengkap || 'Guru Tahfidz',
    surah_id: row.surah_id,
    nomor_surah: surah?.nomor_surah || 0,
    nama_surah: surah?.nama_surah || '-',
    nama_arab: surah?.nama_arab || '',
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
    created_at: row.created_at,
  };
}

function buildWeeklyTrend(rows: SetoranRecord[]): StatsResponse['tren_mingguan'] {
  const buckets = new Map<string, { ziyadah: number; murajaah: number; sum: number; count: number }>();
  for (let i = 6; i >= 0; i--) {
    const key = isoDateDaysAgo(i);
    buckets.set(key, { ziyadah: 0, murajaah: 0, sum: 0, count: 0 });
  }
  for (const r of rows) {
    const dateKey = String(r.tanggal_setoran).slice(0, 10);
    const b = buckets.get(dateKey);
    if (!b) continue;
    if (r.jenis_setoran === 'ziyadah') b.ziyadah += 1;
    else b.murajaah += 1;
    b.sum += Number(r.nilai_akhir);
    b.count += 1;
  }
  return Array.from(buckets.entries()).map(([dateStr, b]) => {
    const d = new Date(`${dateStr}T00:00:00`);
    const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    return {
      label,
      ziyadah: b.ziyadah,
      murajaah: b.murajaah,
      rata_rata: b.count > 0 ? Math.round((b.sum / b.count) * 10) / 10 : 0,
    };
  });
}

// =============================================================================
// USERS & AUTH
// =============================================================================
export async function findUserByUsername(username: string): Promise<StoredUser | null> {
  if (isNeonActive()) {
    await ensureNeonSchema();
    const rows = await sql`
      SELECT id, username, password_hash, nama_lengkap, role, created_at
      FROM users
      WHERE LOWER(username) = LOWER(${username})
      LIMIT 1
    `;
    if (!rows.length) return null;
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      username: String(r.username),
      password_hash: String(r.password_hash),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role as UserRole,
      created_at: String(r.created_at),
    };
  }
  return memoryUsers.find((u) => u.username.toLowerCase() === username.toLowerCase()) || null;
}

export async function findUserById(id: number): Promise<SafeUser | null> {
  if (isNeonActive()) {
    await ensureNeonSchema();
    const rows = await sql`
      SELECT id, username, nama_lengkap, role, created_at
      FROM users
      WHERE id = ${id}
      LIMIT 1
    `;
    if (!rows.length) return null;
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role as UserRole,
      created_at: String(r.created_at),
    };
  }
  const u = memoryUsers.find((item) => item.id === id);
  return u ? mapSafeUser(u) : null;
}

export async function listUsers(): Promise<SafeUser[]> {
  if (isNeonActive()) {
    const rows = await sql`
      SELECT id, username, nama_lengkap, role, created_at
      FROM users
      ORDER BY created_at ASC
    `;
    return (rows as Array<Record<string, unknown>>).map((r) => ({
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role as UserRole,
      created_at: String(r.created_at),
    }));
  }
  return memoryUsers.map(mapSafeUser);
}

export async function createUser(input: {
  username: string;
  password: string;
  nama_lengkap: string;
  role: UserRole;
}): Promise<SafeUser> {
  const password_hash = hashPassword(input.password);
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO users (username, password_hash, nama_lengkap, role)
      VALUES (${input.username}, ${password_hash}, ${input.nama_lengkap}, ${input.role})
      RETURNING id, username, nama_lengkap, role, created_at
    `;
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      username: String(r.username),
      nama_lengkap: String(r.nama_lengkap),
      role: r.role as UserRole,
      created_at: String(r.created_at),
    };
  }
  const existing = memoryUsers.find((u) => u.username.toLowerCase() === input.username.toLowerCase());
  if (existing) {
    throw new Error('DUPLICATE_USERNAME');
  }
  const user: StoredUser = {
    id: nextUserId++,
    username: input.username,
    password_hash,
    nama_lengkap: input.nama_lengkap,
    role: input.role,
    created_at: new Date().toISOString(),
  };
  memoryUsers.push(user);
  return mapSafeUser(user);
}

export async function deleteUserById(id: number): Promise<boolean> {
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

export async function listPreviewUsers(): Promise<SafeUser[]> {
  return memoryUsers.slice(0, 4).map(mapSafeUser);
}

// =============================================================================
// SANTRI (RBAC: ortu hanya melihat anak sendiri via wali_user_id)
// =============================================================================
export async function listSantri(user: SafeUser): Promise<SantriRecord[]> {
  if (isNeonActive()) {
    const isOrtu = user.role === 'ortu';
    const rows = isOrtu
      ? await sql`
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
        `
      : await sql`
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

    return (rows as Array<Record<string, unknown>>).map((r) => ({
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas as KelasSantri,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      wali_username: r.wali_username ? String(r.wali_username) : null,
      created_at: String(r.created_at),
      total_setoran: Number(r.total_setoran),
      rata_rata_nilai: Number(r.rata_rata_nilai),
      surah_lancar_count: Number(r.surah_lancar_count),
      total_ayat_ziyadah: Number(r.total_ayat_ziyadah),
    }));
  }

  const filtered =
    user.role === 'ortu'
      ? memorySantri.filter((s) => s.wali_user_id === user.id)
      : [...memorySantri];

  return filtered
    .sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap))
    .map((s) => {
      const records = memorySetoran.filter((r) => r.santri_id === s.id);
      const avg = records.length
        ? Math.round((records.reduce((acc, r) => acc + r.nilai_akhir, 0) / records.length) * 10) / 10
        : 0;
      const lancarSurahs = new Set(records.filter((r) => r.status_lulus === 'lancar').map((r) => r.surah_id));
      const ayatZiyadah = records
        .filter((r) => r.jenis_setoran === 'ziyadah')
        .reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);
      const wali = s.wali_user_id ? memoryUsers.find((u) => u.id === s.wali_user_id) : null;
      return {
        ...s,
        wali_username: wali?.username ?? null,
        total_setoran: records.length,
        rata_rata_nilai: avg,
        surah_lancar_count: lancarSurahs.size,
        total_ayat_ziyadah: ayatZiyadah,
      };
    });
}

export async function createSantri(input: {
  nis: string;
  nama_lengkap: string;
  kelas: KelasSantri;
  target_juz: number;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
}): Promise<SantriRecord> {
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO santri (nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id)
      VALUES (
        ${input.nis}, ${input.nama_lengkap}, ${input.kelas}, ${input.target_juz},
        ${input.nama_wali}, ${input.no_wa_wali}, ${input.wali_user_id}
      )
      RETURNING id, nis, nama_lengkap, kelas, target_juz, nama_wali, no_wa_wali, wali_user_id, created_at
    `;
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas as KelasSantri,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      created_at: String(r.created_at),
      total_setoran: 0,
      rata_rata_nilai: 0,
      surah_lancar_count: 0,
      total_ayat_ziyadah: 0,
    };
  }
  if (memorySantri.some((s) => s.nis.toLowerCase() === input.nis.toLowerCase())) {
    throw new Error('DUPLICATE_NIS');
  }
  const item: MemorySantri = {
    id: nextSantriId++,
    ...input,
    created_at: new Date().toISOString(),
  };
  memorySantri.push(item);
  return {
    ...item,
    total_setoran: 0,
    rata_rata_nilai: 0,
    surah_lancar_count: 0,
    total_ayat_ziyadah: 0,
  };
}

export async function updateSantri(
  id: number,
  input: {
    nis: string;
    nama_lengkap: string;
    kelas: KelasSantri;
    target_juz: number;
    nama_wali: string;
    no_wa_wali: string;
    wali_user_id: number | null;
  }
): Promise<SantriRecord | null> {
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
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      nis: String(r.nis),
      nama_lengkap: String(r.nama_lengkap),
      kelas: r.kelas as KelasSantri,
      target_juz: Number(r.target_juz),
      nama_wali: String(r.nama_wali),
      no_wa_wali: String(r.no_wa_wali),
      wali_user_id: r.wali_user_id === null ? null : Number(r.wali_user_id),
      created_at: String(r.created_at),
    };
  }
  const idx = memorySantri.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  if (memorySantri.some((s) => s.id !== id && s.nis.toLowerCase() === input.nis.toLowerCase())) {
    throw new Error('DUPLICATE_NIS');
  }
  memorySantri[idx] = { ...memorySantri[idx], ...input };
  return memorySantri[idx];
}

export async function deleteSantriById(id: number): Promise<boolean> {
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

// =============================================================================
// MASTER SURAH
// =============================================================================
export async function listSurah(user: SafeUser): Promise<SurahRecord[]> {
  if (isNeonActive()) {
    const rows =
      user.role === 'ortu'
        ? await sql`
            SELECT
              ms.id, ms.nomor_surah, ms.nama_surah, ms.nama_arab, ms.jumlah_ayat, ms.juz,
              COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' AND s.wali_user_id = ${user.id} THEN st.santri_id END)::int AS santri_lancar_count
            FROM master_surah ms
            LEFT JOIN setoran_tahfidz st ON st.surah_id = ms.id
            LEFT JOIN santri s ON s.id = st.santri_id
            GROUP BY ms.id
            ORDER BY ms.nomor_surah ASC
          `
        : await sql`
            SELECT
              ms.id, ms.nomor_surah, ms.nama_surah, ms.nama_arab, ms.jumlah_ayat, ms.juz,
              COUNT(DISTINCT CASE WHEN st.status_lulus = 'lancar' THEN st.santri_id END)::int AS santri_lancar_count
            FROM master_surah ms
            LEFT JOIN setoran_tahfidz st ON st.surah_id = ms.id
            GROUP BY ms.id
            ORDER BY ms.nomor_surah ASC
          `;
    return (rows as Array<Record<string, unknown>>).map((r) => ({
      id: Number(r.id),
      nomor_surah: Number(r.nomor_surah),
      nama_surah: String(r.nama_surah),
      nama_arab: String(r.nama_arab),
      jumlah_ayat: Number(r.jumlah_ayat),
      juz: Number(r.juz),
      santri_lancar_count: Number(r.santri_lancar_count),
    }));
  }

  const allowedSantriIds =
    user.role === 'ortu'
      ? new Set(memorySantri.filter((s) => s.wali_user_id === user.id).map((s) => s.id))
      : null;

  return [...memorySurah]
    .sort((a, b) => a.nomor_surah - b.nomor_surah)
    .map((ms) => {
      const lancarIds = new Set(
        memorySetoran
          .filter(
            (st) =>
              st.surah_id === ms.id &&
              st.status_lulus === 'lancar' &&
              (!allowedSantriIds || allowedSantriIds.has(st.santri_id))
          )
          .map((st) => st.santri_id)
      );
      return { ...ms, santri_lancar_count: lancarIds.size };
    });
}

export async function createSurah(input: {
  nomor_surah: number;
  nama_surah: string;
  nama_arab: string;
  jumlah_ayat: number;
  juz: number;
}): Promise<SurahRecord> {
  if (isNeonActive()) {
    const rows = await sql`
      INSERT INTO master_surah (nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz)
      VALUES (${input.nomor_surah}, ${input.nama_surah}, ${input.nama_arab}, ${input.jumlah_ayat}, ${input.juz})
      RETURNING id, nomor_surah, nama_surah, nama_arab, jumlah_ayat, juz
    `;
    const r = rows[0] as Record<string, unknown>;
    return {
      id: Number(r.id),
      nomor_surah: Number(r.nomor_surah),
      nama_surah: String(r.nama_surah),
      nama_arab: String(r.nama_arab),
      jumlah_ayat: Number(r.jumlah_ayat),
      juz: Number(r.juz),
      santri_lancar_count: 0,
    };
  }
  if (memorySurah.some((s) => s.nomor_surah === input.nomor_surah)) {
    throw new Error('DUPLICATE_SURAH');
  }
  const surah: SurahRecord = { id: nextSurahId++, ...input, santri_lancar_count: 0 };
  memorySurah.push(surah);
  return surah;
}

// =============================================================================
// SETORAN TAHFIDZ (RBAC: ortu STRICTLY filtered by s.wali_user_id = user.id)
// =============================================================================
export async function listSetoran(user: SafeUser, filters: SetoranFilters): Promise<SetoranRecord[]> {
  let records: SetoranRecord[];

  if (isNeonActive()) {
    const isOrtu = user.role === 'ortu';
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

    records = (rows as Array<Record<string, unknown>>).map((r) => ({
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
      jenis_setoran: r.jenis_setoran as JenisSetoran,
      ayat_mulai: Number(r.ayat_mulai),
      ayat_selesai: Number(r.ayat_selesai),
      nilai_kelancaran: Number(r.nilai_kelancaran),
      nilai_tajwid: Number(r.nilai_tajwid),
      nilai_akhir: Number(r.nilai_akhir),
      status_lulus: r.status_lulus as StatusLulus,
      catatan: String(r.catatan ?? ''),
      tanggal_setoran: String(r.tanggal_setoran).slice(0, 10),
      created_at: String(r.created_at),
    }));
  } else {
    const allowedSantriIds =
      user.role === 'ortu'
        ? new Set(memorySantri.filter((s) => s.wali_user_id === user.id).map((s) => s.id))
        : null;

    records = memorySetoran
      .filter((r) => {
        if (allowedSantriIds && !allowedSantriIds.has(r.santri_id)) return false;
        if (filters.santri_id && r.santri_id !== filters.santri_id) return false;
        if (filters.jenis && r.jenis_setoran !== filters.jenis) return false;
        if (filters.tanggal && r.tanggal_setoran !== filters.tanggal) return false;
        if (filters.status && r.status_lulus !== filters.status) return false;
        return true;
      })
      .map(hydrateMemorySetoran)
      .sort((a, b) => {
        if (a.tanggal_setoran !== b.tanggal_setoran) {
          return b.tanggal_setoran.localeCompare(a.tanggal_setoran);
        }
        return b.id - a.id;
      });
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    return records.filter(
      (r) =>
        r.santri_nama.toLowerCase().includes(q) ||
        r.nama_surah.toLowerCase().includes(q) ||
        r.santri_nis.toLowerCase().includes(q) ||
        r.catatan.toLowerCase().includes(q)
    );
  }
  return records;
}

export async function createSetoran(
  user: SafeUser,
  input: {
    santri_id: number;
    surah_id: number;
    jenis_setoran: JenisSetoran;
    ayat_mulai: number;
    ayat_selesai: number;
    nilai_kelancaran: number;
    nilai_tajwid: number;
    catatan: string;
    tanggal_setoran: string;
  }
): Promise<SetoranRecord> {
  // Validasi surah & batas ayat di server
  let jumlahAyat = 0;
  if (isNeonActive()) {
    const sRows = await sql`SELECT jumlah_ayat FROM master_surah WHERE id = ${input.surah_id} LIMIT 1`;
    if (!sRows.length) throw new Error('SURAH_NOT_FOUND');
    jumlahAyat = Number((sRows[0] as Record<string, unknown>).jumlah_ayat);

    const stRows = await sql`SELECT id FROM santri WHERE id = ${input.santri_id} LIMIT 1`;
    if (!stRows.length) throw new Error('SANTRI_NOT_FOUND');
  } else {
    const surah = memorySurah.find((s) => s.id === input.surah_id);
    if (!surah) throw new Error('SURAH_NOT_FOUND');
    jumlahAyat = surah.jumlah_ayat;
    if (!memorySantri.some((s) => s.id === input.santri_id)) throw new Error('SANTRI_NOT_FOUND');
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
    const newId = Number((inserted[0] as Record<string, unknown>).id);
    const all = await listSetoran(user, { santri_id: input.santri_id });
    const found = all.find((r) => r.id === newId);
    if (found) return found;
    throw new Error('CREATE_FAILED');
  }

  const row: MemorySetoran = {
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
    created_at: new Date().toISOString(),
  };
  memorySetoran.unshift(row);
  return hydrateMemorySetoran(row);
}

export async function deleteSetoranById(id: number): Promise<boolean> {
  if (isNeonActive()) {
    const rows = await sql`DELETE FROM setoran_tahfidz WHERE id = ${id} RETURNING id`;
    return rows.length > 0;
  }
  const idx = memorySetoran.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  memorySetoran.splice(idx, 1);
  return true;
}

// =============================================================================
// STATS (RBAC-scoped)
// =============================================================================
export async function getStats(user: SafeUser): Promise<StatsResponse> {
  const [santriList, setoranList] = await Promise.all([
    listSantri(user),
    listSetoran(user, {}),
  ]);

  const now = new Date();
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const total_setoran = setoranList.length;
  const total_setoran_bulan_ini = setoranList.filter((r) =>
    r.tanggal_setoran.startsWith(currentMonthPrefix)
  ).length;

  const rata_rata_nilai =
    total_setoran > 0
      ? Math.round((setoranList.reduce((acc, r) => acc + r.nilai_akhir, 0) / total_setoran) * 10) / 10
      : 0;

  const total_lancar = setoranList.filter((r) => r.status_lulus === 'lancar').length;
  const total_ulang = setoranList.filter((r) => r.status_lulus === 'ulang').length;
  const persen_lancar = total_setoran > 0 ? Math.round((total_lancar / total_setoran) * 100) : 0;
  const total_ziyadah = setoranList.filter((r) => r.jenis_setoran === 'ziyadah').length;
  const total_murajaah = setoranList.filter((r) => r.jenis_setoran === 'murajaah').length;
  const total_ayat_ziyadah = setoranList
    .filter((r) => r.jenis_setoran === 'ziyadah')
    .reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);

  const progress_santri = santriList
    .map((s) => {
      const sRows = setoranList.filter((r) => r.santri_id === s.id);
      const ayatZiyadah = sRows
        .filter((r) => r.jenis_setoran === 'ziyadah')
        .reduce((acc, r) => acc + (r.ayat_selesai - r.ayat_mulai + 1), 0);
      const surahLancar = new Set(sRows.filter((r) => r.status_lulus === 'lancar').map((r) => r.surah_id)).size;
      const avgScore = sRows.length
        ? Math.round((sRows.reduce((acc, r) => acc + r.nilai_akhir, 0) / sRows.length) * 10) / 10
        : 0;
      const estimasi_juz = Math.round((ayatZiyadah / TOTAL_AYAT_JUZ_30) * 100) / 100;
      const targetAyat = s.target_juz * TOTAL_AYAT_JUZ_30;
      const persen_target = Math.min(100, Math.round((ayatZiyadah / Math.max(1, targetAyat)) * 100));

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
        persen_target,
      };
    })
    .sort((a, b) => b.rata_rata_nilai - a.rata_rata_nilai || b.total_setoran - a.total_setoran);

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
    tren_mingguan: buildWeeklyTrend(setoranList),
  };
}
