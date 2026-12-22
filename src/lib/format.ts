import type { Setoran, UserRole } from '../types';

export function formatTanggalID(isoDate: string): string {
  if (!isoDate) return '-';
  const clean = isoDate.slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTanggalPanjangID(isoDate: string): string {
  if (!isoDate) return '-';
  const clean = isoDate.slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'guru':
      return 'Guru / Ustadz';
    case 'kepsek':
      return 'Kepala Sekolah';
    case 'ortu':
      return 'Orang Tua / Wali';
  }
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits ? `62${digits}` : '';
}

export function buildWhatsAppReportMessage(item: Setoran): string {
  const jenisLabel = item.jenis_setoran === 'ziyadah' ? 'Ziyadah (Hafalan Baru)' : "Muraja'ah (Mengulang)";
  const statusLabel = item.status_lulus === 'lancar' ? 'Lancar' : 'Perlu Mengulang';
  const catatanLine = item.catatan.trim()
    ? item.catatan.trim()
    : 'Alhamdulillah, ananda mengikuti setoran dengan tertib.';

  return [
    `Assalamu'alaikum Warahmatullahi Wabarakatuh,`,
    `Yth. ${item.nama_wali},`,
    ``,
    `Berikut laporan setoran tahfidz ananda di TPQ Ulul Albab:`,
    ``,
    `Nama Santri : ${item.santri_nama}`,
    `Kelas       : ${item.santri_kelas}`,
    `Tanggal     : ${formatTanggalPanjangID(item.tanggal_setoran)}`,
    `Jenis       : ${jenisLabel}`,
    `Surat/Ayat  : QS. ${item.nama_surah} ayat ${item.ayat_mulai}–${item.ayat_selesai}`,
    `Nilai       : Kelancaran ${item.nilai_kelancaran} | Tajwid ${item.nilai_tajwid} | Akhir ${item.nilai_akhir.toFixed(1)}`,
    `Status      : ${statusLabel}`,
    `Catatan     : ${catatanLine}`,
    ``,
    `Mohon dukungan ayah/bunda untuk mendampingi muraja'ah ananda di rumah.`,
    `Jazakumullahu khairan katsiran.`,
    ``,
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh,`,
    `${item.guru_nama}`,
    `TPQ Ulul Albab — Yayasan Adrikma Ulul Albab`,
  ].join('\n');
}

export function buildWhatsAppUrl(phoneRaw: string, message: string): string {
  const phone = normalizeWaPhone(phoneRaw);
  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
