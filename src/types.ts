export type UserRole = 'admin' | 'guru' | 'kepsek' | 'ortu';

export interface User {
  id: number;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  created_at: string;
}

export type KelasSantri = "Pra-Iqro'" | "Iqro' 1–3" | "Iqro' 4–6 & Tahfidz";

export interface Santri {
  id: number;
  nis: string;
  nama_lengkap: string;
  kelas: KelasSantri;
  target_juz: number;
  nama_wali: string;
  no_wa_wali: string;
  wali_user_id: number | null;
  wali_username?: string | null;
  created_at: string;
  total_setoran?: number;
  rata_rata_nilai?: number;
  surah_lancar_count?: number;
  total_ayat_ziyadah?: number;
}

export interface Surah {
  id: number;
  nomor_surah: number;
  nama_surah: string;
  nama_arab: string;
  jumlah_ayat: number;
  juz: number;
  santri_lancar_count?: number;
}

export type JenisSetoran = 'ziyadah' | 'murajaah';
export type StatusLulus = 'lancar' | 'ulang';

export interface Setoran {
  id: number;
  santri_id: number;
  santri_nama: string;
  santri_nis: string;
  santri_kelas: string;
  nama_wali: string;
  no_wa_wali: string;
  guru_id: number | null;
  guru_nama: string;
  surah_id: number;
  nomor_surah: number;
  nama_surah: string;
  nama_arab: string;
  jumlah_ayat_surah: number;
  juz: number;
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

export interface ProgressSantriItem {
  santri_id: number;
  nis: string;
  nama_lengkap: string;
  kelas: string;
  target_juz: number;
  total_setoran: number;
  total_ayat_ziyadah: number;
  surah_lancar_count: number;
  rata_rata_nilai: number;
  estimasi_juz: number;
  persen_target: number;
}

export interface StatsData {
  total_setoran: number;
  total_setoran_bulan_ini: number;
  rata_rata_nilai: number;
  total_santri: number;
  total_lancar: number;
  total_ulang: number;
  persen_lancar: number;
  total_ziyadah: number;
  total_murajaah: number;
  total_ayat_ziyadah: number;
  progress_santri: ProgressSantriItem[];
  tren_mingguan: Array<{
    label: string;
    ziyadah: number;
    murajaah: number;
    rata_rata: number;
  }>;
}

export interface AppModeConfig {
  mode: 'neon' | 'preview';
  needs_setup?: boolean;
  db_error?: boolean;
  preview_enabled: boolean;
  preview_accounts: User[];
}

export type ActiveTab = 'overview' | 'setoran' | 'santri' | 'surah' | 'users';
