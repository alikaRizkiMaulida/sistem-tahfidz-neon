import { neon } from '@neondatabase/serverless';

/**
 * Koneksi Serverless PostgreSQL (Neon Database).
 * DATABASE_URL hanya dibaca di sisi server (tidak pernah diekspos ke browser).
 */
export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.startsWith('postgres'));
}

let cachedSql = null;

export function getSql() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL belum dikonfigurasi pada environment server.');
  }
  if (!cachedSql) {
    cachedSql = neon(process.env.DATABASE_URL);
  }
  return cachedSql;
}

export const sql = new Proxy(() => {}, {
  apply(_target, _thisArg, args) {
    return getSql()(...args);
  },
  get(_target, prop) {
    return getSql()[prop];
  },
});
