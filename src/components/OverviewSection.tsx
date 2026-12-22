import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, BookOpen, CheckCircle2, MessageCircle, Plus, Printer, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatTanggalID } from '../lib/format';
import type { Setoran, StatsData, User } from '../types';
import { ArabesqueDivider, RubElHizbEmblem } from './IslamicDecor';

const HERO_BANNER_IMAGE = '/src/assets/images/dashboard_tahfidz_banner_1797921878830.jpg';

const MOTIVASI_QUOTES = [
  {
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    translation: 'Sebaik-baik kalian adalah yang mempelajari Al-Qur\'an dan mengajarkannya.',
    source: 'HR. Bukhari',
  },
  {
    arabic: 'وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ',
    translation: 'Sesungguhnya telah Kami mudahkan Al-Qur\'an untuk diingat.',
    source: 'QS. Al-Qamar: 17',
  },
  {
    arabic: 'اقْرَءُوا الْقُرْآنَ فَإِنَّهُ يَأْتِي يَوْمَ الْقِيَامَةِ شَفِيعًا لِأَصْحَابِهِ',
    translation: 'Bacalah Al-Qur\'an, kelak ia hadir sebagai pemberi syafaat bagi pembacanya.',
    source: 'HR. Muslim',
  },
];

interface OverviewSectionProps {
  user: User;
  stats: StatsData | null;
  recentSetoran: Setoran[];
  loading: boolean;
  isDark: boolean;
  onOpenNewSetoran: () => void;
  onOpenPrintReport: () => void;
  onOpenWhatsApp: (item: Setoran) => void;
  onGoToSetoran: () => void;
}

export function OverviewSection({
  user,
  stats,
  recentSetoran,
  loading,
  isDark,
  onOpenNewSetoran,
  onOpenPrintReport,
  onOpenWhatsApp,
  onGoToSetoran,
}: OverviewSectionProps) {
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setQuoteIdx((i) => (i + 1) % MOTIVASI_QUOTES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const activeQuote = MOTIVASI_QUOTES[quoteIdx];
  const canInput = user.role === 'admin' || user.role === 'guru';
  const canPrint = user.role === 'admin' || user.role === 'kepsek' || user.role === 'ortu';

  const axisColor = isDark ? '#94A3B8' : '#5F7082';
  const gridColor = isDark ? '#26364D' : '#E2E8F0';
  const primaryBar = isDark ? '#5B94B9' : '#2F5D7C';
  const secondaryBar = '#E89B5B';

  if (loading && !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  const s = stats ?? {
    total_setoran: 0,
    total_setoran_bulan_ini: 0,
    rata_rata_nilai: 0,
    total_santri: 0,
    total_lancar: 0,
    total_ulang: 0,
    persen_lancar: 0,
    total_ziyadah: 0,
    total_murajaah: 0,
    total_ayat_ziyadah: 0,
    progress_santri: [],
    tren_mingguan: [],
  };

  return (
    <div className="space-y-6">
      {/* Panoramic Islamic Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#E89B5B]/35 bg-[#1E3A52] text-white shadow-md animate-fade-up">
        <img
          src={HERO_BANNER_IMAGE}
          alt="Ruang tahfidz bernuansa biru tua dan lentera emas dengan mushaf Al-Quran terbuka"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Measured scrim ensuring high text contrast on the left */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1524]/92 via-[#1E3A52]/80 to-[#1E3A52]/30" />

        {/* Subtle animated geometric star crest in upper corner */}
        <div className="hidden sm:block absolute top-5 right-6 text-[#F3C794]/60 pointer-events-none">
          <RubElHizbEmblem className="w-12 h-12" spin />
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="font-arabic text-xl sm:text-2xl text-[#F3C794] leading-snug" dir="rtl">
              السَّلَامُ عَلَيْكُمْ، {user.nama_lengkap}
            </p>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                {user.role === 'ortu'
                  ? 'Perkembangan Hafalan Ananda'
                  : user.role === 'kepsek'
                    ? 'Ringkasan Tahfidz Sekolah'
                    : 'Dashboard Setoran Tahfidz'}
              </h2>
              <p className="mt-1 text-sm text-slate-200/90">
                {user.role === 'ortu'
                  ? 'Pantau capaian Ziyadah, Muraja\'ah, dan catatan guru untuk ananda secara pribadi.'
                  : user.role === 'kepsek'
                    ? 'Laporan eksekutif baca-saja · TPQ Ulul Albab, Cileungsi - Bogor.'
                    : 'Catat hafalan harian santri dengan penuh ketelitian dan sampaikan ke orang tua.'}
              </p>
            </div>

            {/* Rotating Motivational Hadith / Ayat */}
            <div className="pt-2 flex flex-col gap-1 border-t border-white/15 max-w-xl" key={quoteIdx}>
              <p className="font-arabic text-lg sm:text-xl text-[#F3C794] animate-fade-quote" dir="rtl">
                {activeQuote.arabic}
              </p>
              <p className="text-xs text-slate-200/90 animate-fade-quote">
                &ldquo;{activeQuote.translation}&rdquo; — <span className="font-semibold text-[#F3C794]">{activeQuote.source}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canPrint && (
              <button
                type="button"
                onClick={onOpenPrintReport}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-sm font-medium text-white transition-all whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak Laporan
              </button>
            )}
            {canInput && (
              <button
                type="button"
                onClick={onOpenNewSetoran}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E89B5B] hover:bg-[#dc8b47] text-[#1E293B] text-sm font-bold shadow-sm transition-all hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Input Setoran
              </button>
            )}
          </div>
        </div>
      </section>

      {/* KPI Strip with subtle gold corners & staggered fade-up */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-fade-up animate-delay-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#5F7082] dark:text-[#94A3B8]">
              Setoran Bulan Ini
            </p>
            <BookOpen className="w-4 h-4 text-[#2F5D7C] dark:text-[#E89B5B] shrink-0" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold tabular-nums text-[#1E3A52] dark:text-slate-50">
            {s.total_setoran_bulan_ini}
          </p>
          <p className="mt-1 text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
            Total {s.total_setoran} riwayat tercatat
          </p>
        </div>

        <div className="relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-fade-up animate-delay-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#5F7082] dark:text-[#94A3B8]">
              Rata-Rata Nilai
            </p>
            <Award className="w-4 h-4 text-[#E89B5B] shrink-0" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold tabular-nums text-[#1E3A52] dark:text-slate-50">
            {s.rata_rata_nilai.toFixed(1)}
          </p>
          <p className="mt-1 text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
            Skala 0–100 · batas lancar 75
          </p>
        </div>

        <div className="relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-fade-up animate-delay-3">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#5F7082] dark:text-[#94A3B8]">
              Tingkat Kelancaran
            </p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold tabular-nums text-[#1E3A52] dark:text-slate-50">
            {s.persen_lancar}%
          </p>
          <p className="mt-1 text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
            {s.total_lancar} lancar · {s.total_ulang} ulang
          </p>
        </div>

        <div className="relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-fade-up animate-delay-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-[#5F7082] dark:text-[#94A3B8]">
              {user.role === 'ortu' ? 'Ayat Ziyadah' : 'Santri Aktif'}
            </p>
            <TrendingUp className="w-4 h-4 text-[#2F5D7C] dark:text-[#7BB0D4] shrink-0" />
          </div>
          <p className="mt-2.5 text-2xl sm:text-3xl font-bold tabular-nums text-[#1E3A52] dark:text-slate-50">
            {user.role === 'ortu' ? s.total_ayat_ziyadah : s.total_santri}
          </p>
          <p className="mt-1 text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
            {s.total_ziyadah} ziyadah · {s.total_murajaah} muraja&apos;ah
          </p>
        </div>
      </div>

      <ArabesqueDivider label="الْمُتَابَعَةُ" />

      {/* Charts & Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch animate-fade-up animate-delay-2">
        {/* Weekly Chart */}
        <section className="xl:col-span-7 rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#1E3A52] dark:text-slate-100">
              Aktivitas Setoran 7 Hari Terakhir
            </h3>
            <p className="text-xs text-[#5F7082] dark:text-[#94A3B8]">
              Perbandingan frekuensi hafalan baru (Ziyadah) dan pengulangan (Muraja&apos;ah)
            </p>
          </div>
          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.tren_mingguan} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#0C1524' : '#FFFFFF',
                    borderColor: isDark ? '#26364D' : '#DDE4EC',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: isDark ? '#F1F5F9' : '#1E293B',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="ziyadah" name="Ziyadah" fill={primaryBar} radius={[5, 5, 0, 0]} maxBarSize={32} />
                <Bar dataKey="murajaah" name="Muraja'ah" fill={secondaryBar} radius={[5, 5, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Progress per Santri */}
        <section className="xl:col-span-5 rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-bold text-[#1E3A52] dark:text-slate-100">
              {user.role === 'ortu' ? 'Progres Target Hafalan' : 'Progres & Peringkat Santri'}
            </h3>
            <p className="text-xs text-[#5F7082] dark:text-[#94A3B8]">
              Estimasi capaian terhadap target juz (basis 564 ayat per Juz 30)
            </p>
          </div>

          {s.progress_santri.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-sm text-[#5F7082] dark:text-[#94A3B8]">
              Belum ada data santri yang terhubung.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {s.progress_santri.slice(0, 6).map((item, idx) => (
                <div key={item.santri_id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">
                        {user.role !== 'ortu' && (
                          <span className="text-[#E89B5B] font-bold mr-1.5 tabular-nums">
                            {idx + 1}.
                          </span>
                        )}
                        {item.nama_lengkap}
                      </p>
                      <p className="text-xs text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
                        {item.kelas} · {item.surah_lancar_count} surat lancar · {item.total_ayat_ziyadah} ayat
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold tabular-nums text-[#2F5D7C] dark:text-[#F3C794]">
                        {item.rata_rata_nilai.toFixed(1)}
                      </p>
                      <p className="text-[11px] text-[#5F7082] dark:text-[#94A3B8] tabular-nums">
                        {item.estimasi_juz.toFixed(2)} / {item.target_juz} juz
                      </p>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#2F5D7C] to-[#E89B5B] progress-shimmer transition-all duration-700"
                      style={{ width: `${Math.max(6, item.persen_target)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Setoran Table */}
      <section className="rounded-xl border border-[#DDE4EC] dark:border-[#26364D] bg-white dark:bg-[#162235] overflow-hidden animate-fade-up animate-delay-3">
        <div className="px-5 py-4 border-b border-[#DDE4EC] dark:border-[#26364D] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#1E3A52] dark:text-slate-100">
              Setoran Terbaru
            </h3>
            <p className="text-xs text-[#5F7082] dark:text-[#94A3B8]">
              Lima catatan terakhir yang masuk ke sistem
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSetoran}
            className="text-xs font-semibold text-[#2F5D7C] dark:text-[#F3C794] hover:underline whitespace-nowrap cursor-pointer"
          >
            Lihat semua riwayat
          </button>
        </div>

        {recentSetoran.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#5F7082] dark:text-[#94A3B8]">
            Belum ada riwayat setoran tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE4EC] dark:border-[#26364D] text-xs font-semibold text-[#5F7082] dark:text-[#94A3B8] bg-slate-50/70 dark:bg-[#0F1A2C]/60">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Santri</th>
                  <th className="py-3 px-4">Surat &amp; Ayat</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4 text-right">Nilai Akhir</th>
                  <th className="py-3 px-4">Status</th>
                  {(user.role === 'guru' || user.role === 'admin') && (
                    <th className="py-3 px-5 text-right">Laporan</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-sm">
                {recentSetoran.slice(0, 5).map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 dark:hover:bg-[#1E3A52]/30 transition-colors">
                    <td className="py-3 px-5 tabular-nums whitespace-nowrap text-[#5F7082] dark:text-[#94A3B8]">
                      {formatTanggalID(row.tanggal_setoran)}
                    </td>
                    <td className="py-3 px-4 font-semibold whitespace-nowrap">
                      {row.santri_nama}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span>QS. {row.nama_surah}</span>
                      <span className="font-arabic text-base text-[#2F5D7C] dark:text-[#F3C794] mx-1.5">
                        {row.nama_arab}
                      </span>
                      <span className="text-[#5F7082] dark:text-[#94A3B8] tabular-nums text-xs">
                        · ayat {row.ayat_mulai}–{row.ayat_selesai}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#5F7082] dark:text-[#94A3B8]">
                      {row.jenis_setoran === 'ziyadah' ? 'Ziyadah' : "Muraja'ah"}
                    </td>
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
                    {(user.role === 'guru' || user.role === 'admin') && (
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenWhatsApp(row)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F5D7C] dark:text-[#F3C794] hover:underline cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WA Ortu
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
