import { Plus, Search, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createSurah } from '../lib/api';
import type { Surah, User } from '../types';
import { SurahOctagonBadge } from './IslamicDecor';

const STUDY_HALL_IMAGE = '/src/assets/images/tpq_study_hall_1797921880758.jpg';

interface SurahSectionProps {
  user: User;
  surahList: Surah[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function SurahSection({ user, surahList, loading, onRefresh, onToast }: SurahSectionProps) {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [nomorSurah, setNomorSurah] = useState(67);
  const [namaSurah, setNamaSurah] = useState('');
  const [namaArab, setNamaArab] = useState('');
  const [jumlahAyat, setJumlahAyat] = useState(30);
  const [juz, setJuz] = useState(29);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user.role === 'admin';
  const filtered = surahList.filter((s) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      s.nama_surah.toLowerCase().includes(q) ||
      String(s.nomor_surah).includes(q) ||
      String(s.juz).includes(q)
    );
  });

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createSurah({
        nomor_surah: Number(nomorSurah),
        nama_surah: namaSurah.trim(),
        nama_arab: namaArab.trim(),
        jumlah_ayat: Number(jumlahAyat),
        juz: Number(juz),
      });
      onToast('success', `QS. ${namaSurah.trim()} ditambahkan ke master surat.`);
      setModalOpen(false);
      setNamaSurah('');
      setNamaArab('');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menambahkan surat.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner Ruang Belajar Al-Quran */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E89B5B]/35 bg-[#1E3A52] text-white shadow-md animate-fade-up">
        <img
          src={STUDY_HALL_IMAGE}
          alt="Ruang belajar Al-Quran TPQ Ulul Albab yang terang dan tenang dengan rehal kayu"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1524]/92 via-[#1E3A52]/75 to-[#1E3A52]/35" />
        <div className="relative z-10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <p className="font-arabic text-xl text-[#F3C794]" dir="rtl">
              جُزْءُ عَمَّ وَالْفَاتِحَة
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Master Surat Hafalan
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200/90 tabular-nums">
              {filtered.length} surat tersedia · Kurikulum Al-Fatihah &amp; Juz 30
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama / nomor surat..."
                className="h-10 pl-9 pr-3 w-56 rounded-xl border border-white/25 bg-[#0C1524]/55 backdrop-blur-sm text-sm text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#E89B5B]"
              />
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E89B5B] hover:bg-[#dc8b47] text-[#1E293B] text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Tambah Surat
              </button>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 animate-pulse">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 animate-fade-up animate-delay-1">
          {filtered.map((s) => (
            <article
              key={s.id}
              className="group relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] hover:border-[#E89B5B] dark:hover:border-[#E89B5B] bg-white dark:bg-[#162235] p-4 flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#E89B5B]/0 group-hover:via-[#E89B5B]/80 to-transparent transition-all duration-300"
              />
              <div className="flex items-center gap-3 min-w-0">
                <SurahOctagonBadge number={s.nomor_surah} />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold truncate text-[#1E3A52] dark:text-slate-100">
                    {s.nama_surah}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
                    Juz {s.juz} · {s.jumlah_ayat} ayat
                  </p>
                  {(s.santri_lancar_count ?? 0) > 0 && (
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                      {s.santri_lancar_count} santri lancar
                    </p>
                  )}
                </div>
              </div>
              <p className="font-arabic text-2xl text-[#2F5D7C] dark:text-[#F3C794] shrink-0" dir="rtl">
                {s.nama_arab}
              </p>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162235] shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-bold">Tambah Master Surat</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1">
                    Nomor Surat (1–114)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={114}
                    required
                    value={nomorSurah}
                    onChange={(e) => setNomorSurah(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1">
                    Juz (1–30)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={juz}
                    onChange={(e) => setJuz(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1">
                    Nama Latin
                  </label>
                  <input
                    required
                    value={namaSurah}
                    onChange={(e) => setNamaSurah(e.target.value)}
                    placeholder="Al-Mulk"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1">
                    Jumlah Ayat
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={286}
                    required
                    value={jumlahAyat}
                    onChange={(e) => setJumlahAyat(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1">
                  Nama Arab (opsional)
                </label>
                <input
                  dir="rtl"
                  value={namaArab}
                  onChange={(e) => setNamaArab(e.target.value)}
                  placeholder="الملك"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] font-arabic text-lg"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
