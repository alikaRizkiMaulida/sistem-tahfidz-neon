import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConfigured, sql } from '../lib/db.js';
import { ensureNeonSchema } from './bootstrap.ts';
import type { SafeUser, UserRole } from './types.ts';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 jam

// Cache sesi in-memory khusus mode preview (ketika DATABASE_URL belum dikonfigurasi)
const memorySessions = new Map<string, { user: SafeUser; exp: number }>();

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  if (!plain || !storedHash || !storedHash.startsWith('scrypt$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3) {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

/**
 * Membuat opaque session token acak yang disimpan sebagai hash SHA-256 di Neon (user_sessions).
 * Konsisten di seluruh instance serverless Vercel tanpa bergantung pada SESSION_SECRET.
 */
export async function createSessionToken(user: SafeUser): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const expIso = new Date(Date.now() + TOKEN_TTL_MS).toISOString();

  if (isDatabaseConfigured()) {
    await ensureNeonSchema();
    // Bersihkan sesi kedaluwarsa secara ringan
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

export async function revokeSessionToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  if (isDatabaseConfigured()) {
    await ensureNeonSchema();
    await sql`DELETE FROM user_sessions WHERE token_hash = ${tokenHash}`;
  } else {
    memorySessions.delete(tokenHash);
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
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
        res.status(401).json({ error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' });
        return;
      }
      const r = rows[0] as Record<string, unknown>;
      req.user = {
        id: Number(r.id),
        username: String(r.username),
        nama_lengkap: String(r.nama_lengkap),
        role: r.role as UserRole,
        created_at: String(r.created_at),
      };
      next();
      return;
    }

    const session = memorySessions.get(tokenHash);
    if (!session || session.exp < Date.now()) {
      memorySessions.delete(tokenHash);
      res.status(401).json({ error: 'Sesi Anda telah berakhir. Silakan masuk kembali.' });
      return;
    }
    req.user = session.user;
    next();
  } catch (err) {
    console.error('Session verification error:', err);
    res.status(503).json({ error: 'Gagal memverifikasi sesi ke database. Silakan coba lagi.' });
  }
}

export function requireRoles(allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    if (!allowed.includes(req.user.role)) {
      res.status(403).json({ error: 'Anda tidak memiliki hak akses untuk tindakan ini.' });
      return;
    }
    next();
  };
}
