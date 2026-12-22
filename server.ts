import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireRoles,
  signSessionToken,
  verifyPassword,
} from './server/auth.ts';
import {
  bootstrapFirstAdmin,
  ensureNeonSchema,
  getNeonUserCount,
} from './server/bootstrap.ts';
import {
  createSantri,
  createSetoran,
  createSurah,
  createUser,
  deleteSantriById,
  deleteSetoranById,
  deleteUserById,
  findUserById,
  findUserByUsername,
  getStats,
  isNeonActive,
  listPreviewUsers,
  listSantri,
  listSetoran,
  listSurah,
  listUsers,
  updateSantri,
} from './server/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// -----------------------------------------------------------------------------
// Zod Schemas untuk validasi input server-side
// -----------------------------------------------------------------------------
const loginSchema = z.object({
  username: z.string().trim().min(2).max(60),
  password: z.string().min(1).max(128),
});

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, underscore, atau strip.'),
  password: z.string().min(8, 'Password minimal 8 karakter.').max(128),
  nama_lengkap: z.string().trim().min(2).max(120),
  role: z.enum(['admin', 'guru', 'kepsek', 'ortu']),
});

const santriSchema = z.object({
  nis: z.string().trim().min(3).max(30),
  nama_lengkap: z.string().trim().min(2).max(120),
  kelas: z.enum(["Pra-Iqro'", "Iqro' 1–3", "Iqro' 4–6 & Tahfidz"]),
  target_juz: z.coerce.number().min(0.5).max(30),
  nama_wali: z.string().trim().min(2).max(120),
  no_wa_wali: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{8,25}$/, 'Format nomor WhatsApp tidak valid.'),
  wali_user_id: z.union([z.coerce.number().int().positive(), z.null()]).optional().default(null),
});

const surahSchema = z.object({
  nomor_surah: z.coerce.number().int().min(1).max(114),
  nama_surah: z.string().trim().min(2).max(80),
  nama_arab: z.string().trim().max(80).optional().default(''),
  jumlah_ayat: z.coerce.number().int().min(1).max(286),
  juz: z.coerce.number().int().min(1).max(30),
});

const setoranSchema = z
  .object({
    santri_id: z.coerce.number().int().positive(),
    surah_id: z.coerce.number().int().positive(),
    jenis_setoran: z.enum(['ziyadah', 'murajaah']),
    ayat_mulai: z.coerce.number().int().min(1),
    ayat_selesai: z.coerce.number().int().min(1),
    nilai_kelancaran: z.coerce.number().min(0).max(100),
    nilai_tajwid: z.coerce.number().min(0).max(100),
    catatan: z.string().trim().max(500).optional().default(''),
    tanggal_setoran: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.'),
  })
  .refine((d) => d.ayat_selesai >= d.ayat_mulai, {
    message: 'Ayat selesai harus lebih besar atau sama dengan ayat mulai.',
    path: ['ayat_selesai'],
  });

function parseNumericId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function csvSafeCell(value: unknown): string {
  const raw = String(value ?? '');
  // Neutralisasi potensi formula injection di Excel/Sheets
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function sanitizePhoneNumber(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Header keamanan dasar
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ---------------------------------------------------------------------------
  // Info mode server (aman, tidak pernah membocorkan DATABASE_URL / secret)
  // ---------------------------------------------------------------------------
  app.get('/api/config/mode', async (_req, res) => {
    const neonActive = isNeonActive();
    let needsSetup = false;
    let dbError = false;
    if (neonActive) {
      try {
        await ensureNeonSchema();
        const userCount = await getNeonUserCount();
        needsSetup = userCount === 0;
      } catch (err) {
        console.error('Database initialization check error:', err);
        dbError = true;
      }
    }
    const previewAccounts = !neonActive && !isProduction ? await listPreviewUsers() : [];
    res.json({
      mode: neonActive ? 'neon' : 'preview',
      needs_setup: needsSetup,
      db_error: dbError,
      preview_enabled: !neonActive && !isProduction,
      preview_accounts: previewAccounts,
    });
  });

  // ---------------------------------------------------------------------------
  // Auth Endpoints
  // ---------------------------------------------------------------------------
  app.post('/api/auth/setup', async (req, res) => {
    if (!isNeonActive()) {
      res.status(400).json({ error: 'Setup awal hanya digunakan saat database Neon sudah terhubung.' });
      return;
    }

    const setupSchema = z.object({
      username: z
        .string()
        .trim()
        .min(3, 'Username minimal 3 karakter.')
        .max(60)
        .regex(/^[a-zA-Z0-9._-]+$/, 'Username hanya boleh huruf, angka, titik, underscore, atau strip.'),
      password: z.string().min(8, 'Password minimal 8 karakter.').max(128),
      nama_lengkap: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(120),
      include_sample_data: z.boolean().optional().default(true),
    });

    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data setup tidak valid.' });
      return;
    }

    try {
      const adminUser = await bootstrapFirstAdmin(parsed.data);
      const token = signSessionToken(adminUser);
      res.status(201).json({ token, user: adminUser });
    } catch (err) {
      const msg = (err as { message?: string })?.message;
      if (msg === 'ALREADY_INITIALIZED') {
        res.status(409).json({ error: 'Akun admin sudah dibuat sebelumnya. Silakan login.' });
        return;
      }
      console.error('Setup error:', err);
      res.status(500).json({ error: 'Gagal menyiapkan database Neon. Periksa kembali koneksi DATABASE_URL.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Masukkan username dan password dengan benar.' });
      return;
    }

    try {
      if (isNeonActive()) {
        await ensureNeonSchema();
        const userCount = await getNeonUserCount();
        if (userCount === 0) {
          res.status(409).json({
            error: 'Database sudah siap tetapi belum memiliki akun. Silakan buat akun Admin pertama terlebih dahulu.',
          });
          return;
        }
      }

      const user = await findUserByUsername(parsed.data.username);
      if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
        res.status(401).json({ error: 'Username atau password tidak sesuai.' });
        return;
      }

      const safeUser = {
        id: user.id,
        username: user.username,
        nama_lengkap: user.nama_lengkap,
        role: user.role,
        created_at: user.created_at,
      };
      const token = signSessionToken(safeUser);
      res.json({ token, user: safeUser });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Gagal memproses login. Silakan coba beberapa saat lagi.' });
    }
  });

  // Mode preview saja (nonaktif otomatis ketika DATABASE_URL dikonfigurasi atau di production)
  app.post('/api/auth/preview-session', async (req, res) => {
    if (isNeonActive() || isProduction) {
      res.status(403).json({ error: 'Akses preview tidak tersedia di lingkungan aktif.' });
      return;
    }
    const roleSchema = z.object({ role: z.enum(['admin', 'guru', 'kepsek', 'ortu']) });
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Peran tidak valid.' });
      return;
    }
    try {
      const accounts = await listPreviewUsers();
      const target = accounts.find((a) => a.role === parsed.data.role);
      if (!target) {
        res.status(404).json({ error: 'Akun peran tidak ditemukan.' });
        return;
      }
      const token = signSessionToken(target);
      res.json({ token, user: target });
    } catch (err) {
      console.error('Preview session error:', err);
      res.status(500).json({ error: 'Gagal menyiapkan sesi.' });
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await findUserById(req.user!.id);
      if (!user) {
        res.status(401).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      res.json({ user });
    } catch (err) {
      console.error('Me error:', err);
      res.status(500).json({ error: 'Gagal memuat profil.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Users Management (Admin Only)
  // ---------------------------------------------------------------------------
  app.get('/api/users', requireAuth, requireRoles(['admin']), async (_req, res) => {
    try {
      const users = await listUsers();
      res.json({ data: users });
    } catch (err) {
      console.error('List users error:', err);
      res.status(500).json({ error: 'Gagal memuat daftar pengguna.' });
    }
  });

  app.post('/api/users', requireAuth, requireRoles(['admin']), async (req, res) => {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data pengguna tidak valid.' });
      return;
    }
    try {
      const created = await createUser(parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const code = (err as { code?: string; message?: string })?.code;
      const msg = (err as { message?: string })?.message;
      if (code === '23505' || msg === 'DUPLICATE_USERNAME') {
        res.status(409).json({ error: 'Username sudah digunakan. Pilih username lain.' });
        return;
      }
      console.error('Create user error:', err);
      res.status(500).json({ error: 'Gagal menambahkan pengguna.' });
    }
  });

  app.delete('/api/users/:id', requireAuth, requireRoles(['admin']), async (req: AuthenticatedRequest, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID pengguna tidak valid.' });
      return;
    }
    if (id === req.user!.id) {
      res.status(400).json({ error: 'Anda tidak dapat menghapus akun yang sedang digunakan.' });
      return;
    }
    try {
      const deleted = await deleteUserById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete user error:', err);
      res.status(500).json({ error: 'Gagal menghapus pengguna.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Santri Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/santri', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const data = await listSantri(req.user!);
      res.json({ data });
    } catch (err) {
      console.error('List santri error:', err);
      res.status(500).json({ error: 'Gagal memuat data santri.' });
    }
  });

  app.post('/api/santri', requireAuth, requireRoles(['admin']), async (req, res) => {
    const parsed = santriSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data santri tidak valid.' });
      return;
    }
    try {
      const created = await createSantri({
        ...parsed.data,
        no_wa_wali: sanitizePhoneNumber(parsed.data.no_wa_wali),
        wali_user_id: parsed.data.wali_user_id ?? null,
      });
      res.status(201).json({ data: created });
    } catch (err) {
      const code = (err as { code?: string; message?: string })?.code;
      const msg = (err as { message?: string })?.message;
      if (code === '23505' || msg === 'DUPLICATE_NIS') {
        res.status(409).json({ error: 'NIS santri sudah terdaftar.' });
        return;
      }
      console.error('Create santri error:', err);
      res.status(500).json({ error: 'Gagal menambahkan santri.' });
    }
  });

  app.put('/api/santri/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID santri tidak valid.' });
      return;
    }
    const parsed = santriSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data santri tidak valid.' });
      return;
    }
    try {
      const updated = await updateSantri(id, {
        ...parsed.data,
        no_wa_wali: sanitizePhoneNumber(parsed.data.no_wa_wali),
        wali_user_id: parsed.data.wali_user_id ?? null,
      });
      if (!updated) {
        res.status(404).json({ error: 'Santri tidak ditemukan.' });
        return;
      }
      res.json({ data: updated });
    } catch (err) {
      const code = (err as { code?: string; message?: string })?.code;
      const msg = (err as { message?: string })?.message;
      if (code === '23505' || msg === 'DUPLICATE_NIS') {
        res.status(409).json({ error: 'NIS santri sudah terdaftar.' });
        return;
      }
      console.error('Update santri error:', err);
      res.status(500).json({ error: 'Gagal memperbarui data santri.' });
    }
  });

  app.delete('/api/santri/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID santri tidak valid.' });
      return;
    }
    try {
      const deleted = await deleteSantriById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Santri tidak ditemukan.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete santri error:', err);
      res.status(500).json({ error: 'Gagal menghapus data santri.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Master Surah Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/surah', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const data = await listSurah(req.user!);
      res.json({ data });
    } catch (err) {
      console.error('List surah error:', err);
      res.status(500).json({ error: 'Gagal memuat master surat.' });
    }
  });

  app.post('/api/surah', requireAuth, requireRoles(['admin']), async (req, res) => {
    const parsed = surahSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data surat tidak valid.' });
      return;
    }
    try {
      const created = await createSurah(parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const code = (err as { code?: string; message?: string })?.code;
      const msg = (err as { message?: string })?.message;
      if (code === '23505' || msg === 'DUPLICATE_SURAH') {
        res.status(409).json({ error: 'Nomor surat sudah ada dalam daftar.' });
        return;
      }
      console.error('Create surah error:', err);
      res.status(500).json({ error: 'Gagal menambahkan surat.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Setoran Tahfidz Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/setoran', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const rawSantri = req.query.santri_id;
      const rawJenis = req.query.jenis;
      const rawTanggal = req.query.tanggal;
      const rawStatus = req.query.status;
      const rawSearch = req.query.search;

      const filters: Parameters<typeof listSetoran>[1] = {};
      if (typeof rawSantri === 'string' && rawSantri.trim() !== '') {
        const parsedId = parseNumericId(rawSantri);
        if (!parsedId) {
          res.status(400).json({ error: 'Filter santri_id tidak valid.' });
          return;
        }
        filters.santri_id = parsedId;
      }
      if (rawJenis === 'ziyadah' || rawJenis === 'murajaah') {
        filters.jenis = rawJenis;
      }
      if (rawStatus === 'lancar' || rawStatus === 'ulang') {
        filters.status = rawStatus;
      }
      if (typeof rawTanggal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawTanggal)) {
        filters.tanggal = rawTanggal;
      }
      if (typeof rawSearch === 'string' && rawSearch.trim()) {
        filters.search = rawSearch.trim().slice(0, 100);
      }

      const data = await listSetoran(req.user!, filters);
      res.json({ data });
    } catch (err) {
      console.error('List setoran error:', err);
      res.status(500).json({ error: 'Gagal memuat riwayat setoran.' });
    }
  });

  app.post('/api/setoran', requireAuth, requireRoles(['admin', 'guru']), async (req: AuthenticatedRequest, res) => {
    const parsed = setoranSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data setoran tidak valid.' });
      return;
    }
    try {
      const created = await createSetoran(req.user!, parsed.data);
      res.status(201).json({ data: created });
    } catch (err) {
      const msg = (err as { message?: string })?.message || '';
      if (msg === 'SURAH_NOT_FOUND') {
        res.status(404).json({ error: 'Surat tidak ditemukan.' });
        return;
      }
      if (msg === 'SANTRI_NOT_FOUND') {
        res.status(404).json({ error: 'Santri tidak ditemukan.' });
        return;
      }
      if (msg.startsWith('AYAT_EXCEEDS:')) {
        const max = msg.split(':')[1];
        res.status(400).json({ error: `Ayat selesai melebihi jumlah ayat surat ini (maks. ${max}).` });
        return;
      }
      console.error('Create setoran error:', err);
      res.status(500).json({ error: 'Gagal menyimpan setoran tahfidz.' });
    }
  });

  app.delete('/api/setoran/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
    const id = parseNumericId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'ID setoran tidak valid.' });
      return;
    }
    try {
      const deleted = await deleteSetoranById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Data setoran tidak ditemukan.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete setoran error:', err);
      res.status(500).json({ error: 'Gagal menghapus setoran.' });
    }
  });

  // ---------------------------------------------------------------------------
  // Stats & Export CSV
  // ---------------------------------------------------------------------------
  app.get('/api/stats', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const stats = await getStats(req.user!);
      res.json({ data: stats });
    } catch (err) {
      console.error('Stats error:', err);
      res.status(500).json({ error: 'Gagal memuat statistik tahfidz.' });
    }
  });

  app.get('/api/export/csv', requireAuth, requireRoles(['admin', 'kepsek']), async (req: AuthenticatedRequest, res) => {
    try {
      const rows = await listSetoran(req.user!, {});
      const header = [
        'Tanggal',
        'NIS',
        'Nama Santri',
        'Kelas',
        'Surat',
        'Juz',
        'Ayat Mulai',
        'Ayat Selesai',
        'Jenis Setoran',
        'Nilai Kelancaran',
        'Nilai Tajwid',
        'Nilai Akhir',
        'Status',
        'Guru Penyimak',
        'Catatan',
      ];
      const csvLines = [
        header.map(csvSafeCell).join(','),
        ...rows.map((r) =>
          [
            r.tanggal_setoran,
            r.santri_nis,
            r.santri_nama,
            r.santri_kelas,
            r.nama_surah,
            r.juz,
            r.ayat_mulai,
            r.ayat_selesai,
            r.jenis_setoran === 'ziyadah' ? 'Ziyadah' : "Muraja'ah",
            r.nilai_kelancaran,
            r.nilai_tajwid,
            r.nilai_akhir,
            r.status_lulus === 'lancar' ? 'Lancar' : 'Ulang',
            r.guru_nama,
            r.catatan,
          ]
            .map(csvSafeCell)
            .join(',')
        ),
      ];
      const filename = `rekap-tahfidz-tpq-ulul-albab-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(`\uFEFF${csvLines.join('\n')}`);
    } catch (err) {
      console.error('Export CSV error:', err);
      res.status(500).json({ error: 'Gagal mengekspor data CSV.' });
    }
  });

  // 404 untuk endpoint /api yang tidak dikenal
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite middleware di dev, /dist statis di production)
  // ---------------------------------------------------------------------------
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TPQ Ulul Albab Tahfidz server running on http://localhost:${PORT} (storage: ${
        isNeonActive() ? 'Neon PostgreSQL' : 'Preview In-Memory'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
