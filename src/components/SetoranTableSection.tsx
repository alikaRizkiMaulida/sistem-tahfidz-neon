import { Download, MessageCircle, Plus, Printer, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatTanggalID } from '../lib/format';
import type { JenisSetoran, Santri, Setoran, StatusLulus, User } from '../types';

interface SetoranTableSectionProps {
  user: User;
  records: Setoran[];
  santriList: Santri[];
  loading: boolean;
  filterSantriId: string;
  filterJenis: '' | JenisSetoran;
  filterStatus: '' | StatusLulus;
  filterTanggal: string;
  searchQuery: string;
  onChangeSantriId: (v: string) => void;
  onChangeJenis: (v: '' | JenisSetoran) => void;
  onChangeStatus: (v: '' | StatusLulus) => void;
  onChangeTanggal: (v: string) => void;
  onChangeSearch: (v: string) => void;
  onResetFilters: () => void;
  onOpenNewSetoran: () => void;
  onOpenWhatsApp: (item: Setoran) => void;
  onOpenPrintReport: () => void;
  onExportCsv: () => void;
  onDeleteSetoran: (id: number) => Promise<void>;
}

export function SetoranTableSection({
  user,
  records,
  santriList,
  loading,
  filterSantriId,
  filterJenis,
  filterStatus,
  filterTanggal,
  searchQuery,
  onChangeSantriId,
  onChangeJenis,
  onChangeStatus,
  onChangeTanggal,
  onChangeSearch,
  onResetFilters,
  onOpenNewSetoran,
  onOpenWhatsApp,
  onOpenPrintReport,
  onExportCsv,
  onDeleteSetoran,
}: SetoranTableSectionProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const canInput = user.role === 'admin' || user.role === 'guru';
  const canDelete = user.role === 'admin';
  const canExport = user.role === 'admin' || user.role === 'kepsek';
  const hasFilters = Boolean(filterSantriId || filterJenis || filterStatus || filterTanggal || searchQuery);

  async function handleConfirmDelete(id: number) {
    setDeletingId(id);
    try {
      await onDeleteSetoran(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {records.length} catatan ditampilkan
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1E3A52] dark:text-slate-50">
            Riwayat Setoran Tahfidz
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canExport && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1E293B] text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPrintReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#1E293B] text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak
          </button>
          {canInput && (
            <button
              type="button"
              onClick={onOpenNewSetoran}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Input Setoran
            </button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-3 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cari santri, surat, catatan..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
          />
        </div>

        {user.role !== 'ortu' && (
          <div className="lg:col-span-3">
            <select
              aria-label="Filter berdasarkan santri"
              value={filterSantriId}
              onChange={(e) => onChangeSantriId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
            >
              <option value="">Semua Santri</option>
              {santriList.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.nama_lengkap}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="lg:col-span-2">
          <select
            aria-label="Filter jenis setoran"
            value={filterJenis}
            onChange={(e) => onChangeJenis(e.target.value as '' | JenisSetoran)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
          >
            <option value="">Semua Jenis</option>
            <option value="ziyadah">Ziyadah</option>
            <option value="murajaah">Muraja&apos;ah</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            aria-label="Filter status kelulusan"
            value={filterStatus}
            onChange={(e) => onChangeStatus(e.target.value as '' | StatusLulus)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
          >
            <option value="">Semua Status</option>
            <option value="lancar">Lancar</option>
            <option value="ulang">Ulang</option>
          </select>
        </div>

        <div className={`${user.role === 'ortu' ? 'lg:col-span-4' : 'lg:col-span-2'} flex items-center gap-2`}>
          <input
            type="date"
            aria-label="Filter tanggal setoran"
            value={filterTanggal}
            onChange={(e) => onChangeTanggal(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              title="Reset filter"
              aria-label="Reset semua filter"
              className="h-10 px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#64748B]" />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <p className="text-base font-semibold">Belum ada setoran yang cocok</p>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {hasFilters
                ? 'Coba ubah atau reset filter pencarian Anda.'
                : 'Mulai catat setoran Ziyadah atau Muraja\'ah pertama santri.'}
            </p>
            {canInput && !hasFilters && (
              <button
                type="button"
                onClick={onOpenNewSetoran}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Catat Setoran Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Surat &amp; Ayat</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4 text-right">Lancar</th>
                  <th className="py-3 px-4 text-right">Tajwid</th>
                  <th className="py-3 px-4 text-right">Akhir</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Catatan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
                {records.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap text-[#64748B] dark:text-[#94A3B8]">
                      {formatTanggalID(row.tanggal_setoran)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold">{row.santri_nama}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {row.santri_nis} · {row.santri_kelas}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium">
                        QS. {row.nama_surah}{' '}
                        <span className="font-arabic text-base text-[#2F5D7C] dark:text-[#7BB0D4] ml-1">
                          {row.nama_arab}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        Ayat {row.ayat_mulai}–{row.ayat_selesai} · Juz {row.juz}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#64748B] dark:text-[#94A3B8]">
                      {row.jenis_setoran === 'ziyadah' ? 'Ziyadah' : "Muraja'ah"}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{row.nilai_kelancaran}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{row.nilai_tajwid}</td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums text-[#1E3A52] dark:text-slate-100">
                      {row.nilai_akhir.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          row.status_lulus === 'lancar'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {row.status_lulus === 'lancar' ? 'Lancar' : 'Ulang'}
                      </span>
                    </td>
                    <td className="py-3 px-4 max-w-[220px]">
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate" title={row.catatan}>
                        {row.catatan || '-'}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
                        Oleh {row.guru_nama}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {(user.role === 'guru' || user.role === 'admin' || user.role === 'ortu') && (
                          <button
                            type="button"
                            onClick={() => onOpenWhatsApp(row)}
                            title="Pratinjau Laporan WhatsApp"
                            className="p-1.5 rounded-lg text-[#2F5D7C] dark:text-[#7BB0D4] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          confirmDeleteId === row.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingId === row.id}
                                onClick={() => handleConfirmDelete(row.id)}
                                className="px-2 py-1 text-xs font-semibold rounded bg-rose-600 text-white hover:bg-rose-700 cursor-pointer disabled:opacity-60"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(row.id)}
                              title="Hapus setoran"
                              aria-label={`Hapus setoran ${row.santri_nama}`}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
