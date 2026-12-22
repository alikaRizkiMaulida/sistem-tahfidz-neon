import { Printer, X } from 'lucide-react';
import { formatTanggalID, formatTanggalPanjangID, getRoleLabel } from '../lib/format';
import type { Setoran, StatsData, User } from '../types';
import { ArabesqueDivider, RubElHizbEmblem } from './IslamicDecor';

interface PrintReportModalProps {
  open: boolean;
  user: User;
  stats: StatsData | null;
  records: Setoran[];
  onClose: () => void;
}

export function PrintReportModal({ open, user, stats, records, onClose }: PrintReportModalProps) {
  if (!open) return null;

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px] print-sheet">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-modal-title"
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162235] shadow-xl print-sheet"
      >
        {/* Non-print toolbar */}
        <div className="no-print sticky top-0 z-10 px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162235] flex items-center justify-between gap-4">
          <div>
            <h2 id="print-modal-title" className="text-lg font-bold tracking-tight">
              Pratinjau Laporan Resmi
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Siap cetak dalam format A4 Portrait (@media print)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Sekarang
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable sheet */}
        <div className="p-8 sm:p-10 bg-white text-[#1E293B] space-y-6">
          {/* Kop Surat */}
          <div className="text-center pb-2 space-y-1.5">
            <div className="flex items-center justify-center gap-3 text-[#2F5D7C]">
              <RubElHizbEmblem className="w-5 h-5 text-[#E89B5B]" />
              <p className="font-arabic text-2xl text-[#2F5D7C]">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
              <RubElHizbEmblem className="w-5 h-5 text-[#E89B5B]" />
            </div>
            <h3 className="text-xl font-bold tracking-tight text-[#1E3A52]">
              YAYASAN ADRIKMA ULUL ALBAB
            </h3>
            <p className="text-base font-semibold text-[#2F5D7C]">
              TPQ ULUL ALBAB — LAPORAN PERKEMBANGAN TAHFIDZ
            </p>
            <p className="text-xs text-[#64748B]">
              Cileungsi, Kabupaten Bogor, Jawa Barat · Dicetak pada {formatTanggalPanjangID(today)}
            </p>
            <ArabesqueDivider className="pt-2" />
          </div>

          {/* Summary Row */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-xs text-[#64748B]">Total Setoran</p>
                <p className="text-lg font-bold tabular-nums">{stats.total_setoran}</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-xs text-[#64748B]">Rata-Rata Nilai</p>
                <p className="text-lg font-bold tabular-nums">{stats.rata_rata_nilai.toFixed(1)}</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-xs text-[#64748B]">Tingkat Lancar</p>
                <p className="text-lg font-bold tabular-nums">{stats.persen_lancar}%</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <p className="text-xs text-[#64748B]">Jumlah Santri</p>
                <p className="text-lg font-bold tabular-nums">{stats.total_santri}</p>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="print-table w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-[#1E293B]">
                  <th className="py-2 px-2.5 border border-slate-300">No</th>
                  <th className="py-2 px-2.5 border border-slate-300">Tanggal</th>
                  <th className="py-2 px-2.5 border border-slate-300">Santri</th>
                  <th className="py-2 px-2.5 border border-slate-300">Surat &amp; Ayat</th>
                  <th className="py-2 px-2.5 border border-slate-300">Jenis</th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right">Lancar</th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right">Tajwid</th>
                  <th className="py-2 px-2.5 border border-slate-300 text-right">Akhir</th>
                  <th className="py-2 px-2.5 border border-slate-300">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-1.5 px-2.5 border border-slate-300 tabular-nums">{idx + 1}</td>
                    <td className="py-1.5 px-2.5 border border-slate-300 tabular-nums whitespace-nowrap">
                      {formatTanggalID(row.tanggal_setoran)}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 font-medium">{row.santri_nama}</td>
                    <td className="py-1.5 px-2.5 border border-slate-300">
                      QS. {row.nama_surah} ({row.ayat_mulai}–{row.ayat_selesai})
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300">
                      {row.jenis_setoran === 'ziyadah' ? 'Ziyadah' : "Muraja'ah"}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 text-right tabular-nums">
                      {row.nilai_kelancaran}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 text-right tabular-nums">
                      {row.nilai_tajwid}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300 text-right font-bold tabular-nums">
                      {row.nilai_akhir.toFixed(1)}
                    </td>
                    <td className="py-1.5 px-2.5 border border-slate-300">
                      {row.status_lulus === 'lancar' ? 'Lancar' : 'Ulang'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Signature Block */}
          <div className="pt-8 grid grid-cols-2 gap-8 text-xs text-center">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold mt-0.5">Kepala TPQ Ulul Albab</p>
              <div className="h-16" />
              <p className="font-semibold underline">Ustadz Rahmat Hidayat</p>
            </div>
            <div>
              <p>Cileungsi, {formatTanggalID(today)}</p>
              <p className="font-semibold mt-0.5">Dicetak oleh ({getRoleLabel(user.role)})</p>
              <div className="h-16" />
              <p className="font-semibold underline">{user.nama_lengkap}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
