import type {
  AppModeConfig,
  JenisSetoran,
  KelasSantri,
  Santri,
  Setoran,
  StatsData,
  StatusLulus,
  Surah,
  User,
  UserRole,
} from '../types';

// Bearer token disimpan strictly di memori JS (tidak pernah di localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let message = `Terjadi kesalahan saat menghubungi server (HTTP ${res.status}).`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      if (res.status === 404) {
        message = 'Endpoint API tidak ditemukan (HTTP 404). Pastikan fungsi serverless Vercel sudah ter-deploy.';
      }
    }
    throw new ApiError(message, res.status);
  }
  return (await res.json()) as T;
}

export async function fetchAppMode(): Promise<AppModeConfig> {
  return request<AppModeConfig>('/api/config/mode');
}

export async function login(username: string, password: string): Promise<{ token: string; user: User }> {
  const data = await request<{ token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAuthToken(data.token);
  return data;
}

export async function setupFirstAdmin(payload: {
  username: string;
  password: string;
  nama_lengkap: string;
  include_sample_data: boolean;
}): Promise<{ token: string; user: User }> {
  const data = await request<{ token: string; user: User }>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function previewLogin(role: UserRole): Promise<{ token: string; user: User }> {
  const data = await request<{ token: string; user: User }>('/api/auth/preview-session', {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
  setAuthToken(data.token);
  return data;
}

export async function logout(): Promise<void> {
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } finally {
    setAuthToken(null);
  }
}

export async function fetchStats(): Promise<StatsData> {
  const res = await request<{ data: StatsData }>('/api/stats');
  return res.data;
}

export async function fetchSantri(): Promise<Santri[]> {
  const res = await request<{ data: Santri[] }>('/api/santri');
  return res.data;
}

export async function createSantri(payload: {
  nis: string;
  nama_lengkap: string;
  kelas: KelasSantri;
  target_juz: number;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
}): Promise<Santri> {
  const res = await request<{ data: Santri }>('/api/santri', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateSantri(
  id: number,
  payload: {
    nis: string;
    nama_lengkap: string;
    kelas: KelasSantri;
    target_juz: number;
    nama_wali: string;
    no_wa_wali: string;
    wali_user_id: number | null;
  }
): Promise<Santri> {
  const res = await request<{ data: Santri }>(`/api/santri/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteSantri(id: number): Promise<void> {
  await request(`/api/santri/${id}`, { method: 'DELETE' });
}

export async function fetchSurah(): Promise<Surah[]> {
  const res = await request<{ data: Surah[] }>('/api/surah');
  return res.data;
}

export async function createSurah(payload: {
  nomor_surah: number;
  nama_surah: string;
  nama_arab: string;
  jumlah_ayat: number;
  juz: number;
}): Promise<Surah> {
  const res = await request<{ data: Surah }>('/api/surah', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function fetchSetoran(params: {
  santri_id?: string;
  jenis?: '' | JenisSetoran;
  tanggal?: string;
  status?: '' | StatusLulus;
  search?: string;
}): Promise<Setoran[]> {
  const sp = new URLSearchParams();
  if (params.santri_id) sp.set('santri_id', params.santri_id);
  if (params.jenis) sp.set('jenis', params.jenis);
  if (params.tanggal) sp.set('tanggal', params.tanggal);
  if (params.status) sp.set('status', params.status);
  if (params.search && params.search.trim()) sp.set('search', params.search.trim());
  const qs = sp.toString();
  const res = await request<{ data: Setoran[] }>(`/api/setoran${qs ? `?${qs}` : ''}`);
  return res.data;
}

export async function createSetoran(payload: {
  santri_id: number;
  surah_id: number;
  jenis_setoran: JenisSetoran;
  ayat_mulai: number;
  ayat_selesai: number;
  nilai_kelancaran: number;
  nilai_tajwid: number;
  catatan: string;
  tanggal_setoran: string;
}): Promise<Setoran> {
  const res = await request<{ data: Setoran }>('/api/setoran', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteSetoran(id: number): Promise<void> {
  await request(`/api/setoran/${id}`, { method: 'DELETE' });
}

export async function fetchUsers(): Promise<User[]> {
  const res = await request<{ data: User[] }>('/api/users');
  return res.data;
}

export async function createUser(payload: {
  username: string;
  password: string;
  nama_lengkap: string;
  role: UserRole;
}): Promise<User> {
  const res = await request<{ data: User }>('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteUser(id: number): Promise<void> {
  await request(`/api/users/${id}`, { method: 'DELETE' });
}

export async function downloadCsvExport(): Promise<void> {
  const headers = new Headers();
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`);
  const res = await fetch('/api/export/csv', { headers });
  if (!res.ok) {
    throw new ApiError('Gagal mengekspor CSV.', res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-tahfidz-tpq-ulul-albab-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
