import { CheckCircle2, MessageCircle, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createSetoran } from '../lib/api';
import type { JenisSetoran, Santri, Setoran, Surah } from '../types';

interface SetoranFormModalProps {
  open: boolean;
  santriList: Santri[];
  surahList: Surah[];
  onClose: () => void;
  onSaved: (record: Setoran) => void;
  onOpenWhatsApp: (record: Setoran) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function SetoranFormModal({
  open,
  santriList,
  surahList,
  onClose,
  onSaved,
  onOpenWhatsApp,
  onToast,
}: SetoranFormModalProps) {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [santriId, setSantriId] = useState<string>('');
  const [surahId, setSurahId] = useState<string>('');
  const [jenis, setJenis] = useState<JenisSetoran>('ziyadah');
  const [ayatMulai, setAyatMulai] = useState<number>(1);
  const [ayatSelesai, setAyatSelesai] = useState<number>(5);
  const [kelancaran, setKelancaran] = useState<number>(85);
  const [tajwid, setTajwid] = useState<number>(85);
  const [catatan, setCatatan] = useState<string>('');
  const [tanggal, setTanggal] = useState<string>(todayIso);
  const [submitting, setSubmitting] = useState(false);
  const [savedRecord, setSavedRecord] = useState<Setoran | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setSavedRecord(null);
    setErrorMsg('');
    setTanggal(new Date().toISOString().slice(0, 10));
    if (!santriId && santriList.length > 0) setSantriId(String(santriList[0].id));
    if (!surahId && surahList.length > 0) {
      const anNaba = surahList.find((s) => s.nomor_surah === 78) ?? surahList[0];
      setSurahId(String(anNaba.id));
      setAyatMulai(1);
      setAyatSelesai(Math.min(10, anNaba.jumlah_ayat));
    }
  }, [open, santriList, surahList]);

  const selectedSurah = useMemo(
    () => surahList.find((s) => String(s.id) === surahId) ?? null,
    [surahList, surahId]
  );

  const previewNilaiAkhir = Math.round(((kelancaran + tajwid) / 2) * 10) / 10;
  const previewStatus = previewNilaiAkhir >= 75 ? 'lancar' : 'ulang';

  function handleSurahChange(nextId: string) {
    setSurahId(nextId);
    const target = surahList.find((s) => String(s.id) === nextId);
    if (target) {
      setAyatMulai(1);
      setAyatSelesai(Math.min(10, target.jumlah_ayat));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    if (!santriId || !surahId) {
      setErrorMsg('Pilih santri dan surat terlebih dahulu.');
      return;
    }
    if (ayatMulai < 1 || ayatSelesai < ayatMulai) {
      setErrorMsg('Rentang ayat tidak valid. Ayat selesai harus >= ayat mulai.');
      return;
    }
    if (selectedSurah && ayatSelesai > selectedSurah.jumlah_ayat) {
      setErrorMsg(`Ayat selesai maksimal ${selectedSurah.jumlah_ayat} untuk QS. ${selectedSurah.nama_surah}.`);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSetoran({
        santri_id: Number(santriId),
        surah_id: Number(surahId),
        jenis_setoran: jenis,
        ayat_mulai: ayatMulai,
        ayat_selesai: ayatSelesai,
        nilai_kelancaran: kelancaran,
        nilai_tajwid: tajwid,
        catatan: catatan.trim(),
        tanggal_setoran: tanggal,
      });
      setSavedRecord(created);
      onSaved(created);
      onToast('success', `Setoran ${created.santri_nama} berhasil disimpan.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menyimpan setoran.';
      setErrorMsg(message);
      onToast('error', message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForNext() {
    setSavedRecord(null);
    setCatatan('');
    setKelancaran(85);
    setTajwid(85);
    setErrorMsg('');
  }

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="setoran-modal-title"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xl"
      >
        <div className="sticky top-0 z-10 px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] flex items-center justify-between gap-4">
          <div>
            <h2 id="setoran-modal-title" className="text-lg font-bold tracking-tight">
              Input Setoran Tahfidz
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Nilai akhir dan status lulus dihitung otomatis oleh server
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {savedRecord ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-base font-semibold">Setoran Berhasil Disimpan</h3>
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
                  {savedRecord.santri_nama} · QS. {savedRecord.nama_surah} ayat {savedRecord.ayat_mulai}–{savedRecord.ayat_selesai}
                </p>
                <p className="text-sm font-semibold tabular-nums mt-1">
                  Nilai Akhir: {savedRecord.nilai_akhir.toFixed(1)} ·{' '}
                  <span
                    className={
                      savedRecord.status_lulus === 'lancar'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }
                  >
                    {savedRecord.status_lulus === 'lancar' ? 'Lancar' : 'Perlu Mengulang'}
                  </span>
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleResetForNext}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Input Setoran Lain
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWhatsApp(savedRecord);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Kirim Laporan ke WA Ortu
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="setoran-santri" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Santri
                </label>
                <select
                  id="setoran-santri"
                  value={santriId}
                  onChange={(e) => setSantriId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                >
                  {santriList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama_lengkap} ({s.kelas})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="setoran-tanggal" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Tanggal Setoran
                </label>
                <input
                  id="setoran-tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-6">
                <label htmlFor="setoran-surah" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Surat
                </label>
                <select
                  id="setoran-surah"
                  value={surahId}
                  onChange={(e) => handleSurahChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                >
                  {surahList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nomor_surah}. {s.nama_surah} ({s.jumlah_ayat} ayat)
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="setoran-ayat-mulai" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Ayat Mulai
                </label>
                <input
                  id="setoran-ayat-mulai"
                  type="number"
                  min={1}
                  max={selectedSurah?.jumlah_ayat ?? 286}
                  value={ayatMulai}
                  onChange={(e) => setAyatMulai(Math.max(1, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                />
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="setoran-ayat-selesai" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                  Ayat Selesai
                </label>
                <input
                  id="setoran-ayat-selesai"
                  type="number"
                  min={ayatMulai}
                  max={selectedSurah?.jumlah_ayat ?? 286}
                  value={ayatSelesai}
                  onChange={(e) => setAyatSelesai(Math.max(1, Number(e.target.value)))}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
                />
              </div>
            </div>

            {selectedSurah && (
              <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>Juz {selectedSurah.juz} · Total {selectedSurah.jumlah_ayat} ayat</span>
                <span className="font-arabic text-base text-[#2F5D7C] dark:text-[#7BB0D4]" dir="rtl">
                  {selectedSurah.nama_arab}
                </span>
              </div>
            )}

            {/* Jenis Setoran Segmented Toggle */}
            <div>
              <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Jenis Setoran
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setJenis('ziyadah')}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                    jenis === 'ziyadah'
                      ? 'bg-[#2F5D7C] text-white shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-slate-100'
                  }`}
                >
                  Ziyadah (Baru)
                </button>
                <button
                  type="button"
                  onClick={() => setJenis('murajaah')}
                  className={`py-2 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                    jenis === 'murajaah'
                      ? 'bg-[#E89B5B] text-[#1E293B] shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#1E293B] dark:hover:text-slate-100'
                  }`}
                >
                  Muraja&apos;ah (Ulang)
                </button>
              </div>
            </div>

            {/* Nilai Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="setoran-kelancaran" className="font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Nilai Kelancaran
                  </label>
                  <span className="font-bold tabular-nums text-sm">{kelancaran}</span>
                </div>
                <input
                  id="setoran-kelancaran"
                  type="range"
                  min={0}
                  max={100}
                  value={kelancaran}
                  onChange={(e) => setKelancaran(Number(e.target.value))}
                  className="w-full accent-[#2F5D7C]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="setoran-tajwid" className="font-medium text-[#64748B] dark:text-[#94A3B8]">
                    Nilai Tajwid &amp; Makhraj
                  </label>
                  <span className="font-bold tabular-nums text-sm">{tajwid}</span>
                </div>
                <input
                  id="setoran-tajwid"
                  type="range"
                  min={0}
                  max={100}
                  value={tajwid}
                  onChange={(e) => setTajwid(Number(e.target.value))}
                  className="w-full accent-[#2F5D7C]"
                />
              </div>
            </div>

            {/* Computed Summary */}
            <div className="flex items-center justify-between py-3 px-4 rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700/80">
              <div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Estimasi Nilai Akhir</p>
                <p className="text-2xl font-bold tabular-nums text-[#1E3A52] dark:text-slate-50">
                  {previewNilaiAkhir.toFixed(1)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Status Otomatis</p>
                <p
                  className={`text-sm font-bold ${
                    previewStatus === 'lancar'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {previewStatus === 'lancar' ? 'Lancar (≥ 75)' : 'Ulang (< 75)'}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="setoran-catatan" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Catatan Guru (opsional)
              </label>
              <textarea
                id="setoran-catatan"
                rows={3}
                maxLength={500}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Perhatikan panjang mad asli di ayat 4, lanjutkan muraja'ah di rumah."
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C] resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Setoran'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
