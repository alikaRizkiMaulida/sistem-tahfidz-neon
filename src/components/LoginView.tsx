import { BookOpen, Eye, EyeOff, Lock, Moon, Shield, Sun, User as UserIcon, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { login, previewLogin, setupFirstAdmin } from '../lib/api';
import { getRoleLabel } from '../lib/format';
import type { AppModeConfig, User, UserRole } from '../types';
import { ArabesqueDivider, RubElHizbEmblem } from './IslamicDecor';

const LOGIN_MOSQUE_IMAGE = '/src/assets/images/login_mosque_quran_1797921879955.jpg';

interface LoginViewProps {
  modeConfig: AppModeConfig | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: User) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Kelola santri, akun, surat, setoran, dan ekspor CSV',
  guru: 'Input setoran cepat & kirim laporan WhatsApp orang tua',
  kepsek: 'Ringkasan eksekutif baca-saja & cetak laporan resmi',
  ortu: 'Pantau hafalan dan nilai khusus anak sendiri',
};

export function LoginView({
  modeConfig,
  isDark,
  onToggleTheme,
  onAuthenticated,
  onToast,
}: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [includeSampleData, setIncludeSampleData] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [previewLoadingRole, setPreviewLoadingRole] = useState<UserRole | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const isSetupMode = Boolean(modeConfig?.mode === 'neon' && modeConfig?.needs_setup);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (isSetupMode) {
      if (!namaLengkap.trim() || !username.trim() || password.length < 8) {
        setErrorMsg('Isi nama lengkap, username (min. 3 karakter), dan password (min. 8 karakter).');
        return;
      }
      setLoading(true);
      try {
        const res = await setupFirstAdmin({
          nama_lengkap: namaLengkap.trim(),
          username: username.trim(),
          password,
          include_sample_data: includeSampleData,
        });
        onToast('success', `Akun Admin ${res.user.nama_lengkap} berhasil dibuat & database siap digunakan.`);
        onAuthenticated(res.user);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal membuat akun Admin.';
        setErrorMsg(message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!username.trim() || !password) {
      setErrorMsg('Mohon isi username dan password.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(username.trim(), password);
      onToast('success', `Selamat datang, ${res.user.nama_lengkap}.`);
      onAuthenticated(res.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal masuk ke sistem.';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePreviewRole(role: UserRole) {
    setErrorMsg('');
    setPreviewLoadingRole(role);
    try {
      const res = await previewLogin(role);
      onToast('info', `Masuk sebagai ${getRoleLabel(role)} — ${res.user.nama_lengkap}.`);
      onAuthenticated(res.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat sesi peran.';
      setErrorMsg(message);
    } finally {
      setPreviewLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col islamic-lattice-bg text-[#1E293B] dark:text-[#F1F5F9] relative overflow-x-clip">
      {/* Subtle golden morning glow accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/4 w-[420px] h-[420px] rounded-full bg-[#E89B5B]/15 blur-3xl animate-lantern-glow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 right-1/4 w-[380px] h-[380px] rounded-full bg-[#2F5D7C]/15 dark:bg-[#4A82A8]/20 blur-3xl animate-lantern-glow"
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-10 h-10 rounded-xl bg-[#1E3A52] text-[#F3C794] flex items-center justify-center shrink-0 shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="font-bold text-base tracking-tight whitespace-nowrap text-[#1E3A52] dark:text-slate-100">
            TPQ Ulul Albab
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-[#162235]/90 backdrop-blur hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Ganti tema tampilan"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-[#E89B5B]" /> : <Moon className="w-3.5 h-3.5 text-[#2F5D7C]" />}
          {isDark ? 'Mode Terang' : 'Mode Gelap'}
        </button>
      </header>

      {/* Main Split Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-4 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Islamic Arch Photography Showcase */}
        <section className="lg:col-span-6 relative flex flex-col justify-between animate-fade-up">
          <div className="relative w-full h-full min-h-[420px] sm:min-h-[500px] lg:min-h-[580px] islamic-arch-frame overflow-hidden border-2 border-[#E89B5B]/45 bg-gradient-to-br from-[#1E3A52] via-[#2F5D7C] to-[#162235] shadow-xl group">
            <img
              src={LOGIN_MOSQUE_IMAGE}
              alt="Al-Quran terbuka di atas rehal kayu di dalam lengkungan masjid TPQ Ulul Albab"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />

            {/* Measured dark contrast scrim for readable calligraphy & typography */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C1524]/92 via-[#1E3A52]/40 to-[#0C1524]/45" />

            {/* Floating rotating geometric star at top center */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-[#F3C794]">
              <RubElHizbEmblem className="w-9 h-9 opacity-85" spin />
            </div>

            {/* Bottom Editorial Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9 text-white space-y-4">
              <p className="font-arabic text-2xl sm:text-3xl text-[#F3C794] leading-snug" dir="rtl">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-white [text-wrap:balance]">
                  Sistem Tahfidz &amp; Setoran Hafalan Siswa
                </h1>
                <p className="text-sm text-slate-200/90 leading-relaxed max-w-md">
                  Menjaga kemuliaan Al-Qur&apos;an melalui pencatatan Ziyadah, Muraja&apos;ah, dan sinergi bimbingan bersama orang tua.
                </p>
              </div>
              <ArabesqueDivider className="pt-1" />
              <div className="grid grid-cols-3 gap-3 text-xs pt-1">
                <div>
                  <p className="text-[#F3C794]/80">Lembaga</p>
                  <p className="font-semibold text-white mt-0.5 leading-snug">Yayasan Adrikma</p>
                </div>
                <div>
                  <p className="text-[#F3C794]/80">Wilayah</p>
                  <p className="font-semibold text-white mt-0.5 leading-snug">Cileungsi, Bogor</p>
                </div>
                <div>
                  <p className="text-[#F3C794]/80">Target</p>
                  <p className="font-semibold text-white mt-0.5 leading-snug">Al-Fatihah &amp; Juz 30</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto lg:mr-0 flex flex-col justify-center animate-fade-up animate-delay-1">
          <div className="relative rounded-2xl border border-[#DDE4EC] dark:border-[#26364D] bg-white/95 dark:bg-[#162235]/95 backdrop-blur-sm p-6 sm:p-8 shadow-lg space-y-6 overflow-hidden">
            {/* Top gold ornamental accent hairline */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1E3A52] via-[#E89B5B] to-[#2F5D7C]"
            />

            <div className="space-y-1.5 text-center sm:text-left">
              <p className="font-arabic text-xl text-[#E89B5B]" dir="rtl">
                السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
              </p>
              <h2 className="text-xl font-bold tracking-tight text-[#1E3A52] dark:text-slate-50">
                {isSetupMode ? 'Buat Akun Admin Pertama' : 'Masuk ke Portal Tahfidz'}
              </h2>
              <p className="text-sm text-[#5F7082] dark:text-[#94A3B8]">
                {isSetupMode
                  ? 'Tabel database Neon Anda sudah disiapkan otomatis. Silakan buat akun Administrator pertama untuk mulai.'
                  : 'Gunakan akun Admin, Guru, Kepala Sekolah, atau Orang Tua.'}
              </p>
            </div>

            {modeConfig?.db_error && (
              <div
                role="alert"
                className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-sm text-amber-800 dark:text-amber-300"
              >
                Koneksi database Neon belum berhasil diinisialisasi. Periksa nilai <code>DATABASE_URL</code> di pengaturan Secrets.
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSetupMode && (
                <div>
                  <label htmlFor="setup-nama" className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1.5">
                    Nama Lengkap Admin
                  </label>
                  <input
                    id="setup-nama"
                    type="text"
                    required
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Contoh: H. Abdul Karim"
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C] dark:focus:ring-[#E89B5B] transition"
                  />
                </div>
              )}

              <div>
                <label htmlFor="login-username" className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={isSetupMode ? 'Contoh: admin' : 'Contoh: guru_ahmad'}
                    className="w-full h-11 pl-10 pr-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C] dark:focus:ring-[#E89B5B] transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-[#5F7082] dark:text-[#94A3B8] mb-1.5">
                  {isSetupMode ? 'Password (min. 8 karakter)' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetupMode ? 'Minimal 8 karakter' : 'Masukkan password'}
                    className="w-full h-11 pl-10 pr-10 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0C1524] text-sm focus:outline-none focus:ring-2 focus:ring-[#2F5D7C] dark:focus:ring-[#E89B5B] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <label className="flex items-start gap-2.5 text-xs text-[#5F7082] dark:text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSampleData}
                    onChange={(e) => setIncludeSampleData(e.target.checked)}
                    className="mt-0.5 accent-[#2F5D7C]"
                  />
                  <span>Muat 6 data contoh santri &amp; 12 riwayat setoran TPQ Ulul Albab agar dashboard langsung terisi.</span>
                </label>
              )}

              <button
                type="submit"
                disabled={loading || previewLoadingRole !== null}
                className="w-full h-11 rounded-lg bg-[#1E3A52] hover:bg-[#2F5D7C] text-white text-sm font-semibold transition-all shadow-sm hover:shadow disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading
                  ? isSetupMode
                    ? 'Menyiapkan Database...'
                    : 'Memverifikasi...'
                  : isSetupMode
                    ? 'Buat Admin & Masuk'
                    : 'Masuk ke Dashboard'}
              </button>
            </form>

            {modeConfig?.preview_enabled && modeConfig.preview_accounts.length > 0 && (
              <div className="pt-2 space-y-3">
                <ArabesqueDivider label="أَوْ" />
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#5F7082] dark:text-[#94A3B8]">
                    Akses Cepat Peran (Mode Preview)
                  </p>
                  <Shield className="w-3.5 h-3.5 text-[#E89B5B]" />
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {modeConfig.preview_accounts.map((acc) => {
                    const isBusy = previewLoadingRole === acc.role;
                    return (
                      <button
                        key={acc.role}
                        type="button"
                        disabled={loading || previewLoadingRole !== null}
                        onClick={() => handlePreviewRole(acc.role)}
                        className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#E89B5B] dark:hover:border-[#E89B5B] hover:bg-amber-50/40 dark:hover:bg-[#1E3A52]/50 transition-all hover:-translate-y-0.5 flex items-center justify-between gap-3 disabled:opacity-60 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[#1E293B] dark:text-[#F1F5F9]">
                              {getRoleLabel(acc.role)}
                            </span>
                            <span className="text-xs text-[#5F7082] dark:text-[#94A3B8] truncate">
                              · {acc.nama_lengkap}
                            </span>
                          </div>
                          <p className="text-xs text-[#5F7082] dark:text-[#94A3B8] truncate mt-0.5">
                            {ROLE_DESCRIPTIONS[acc.role]}
                          </p>
                        </div>
                        <Users className="w-4 h-4 text-[#2F5D7C] dark:text-[#E89B5B] shrink-0" />
                        {isBusy && <span className="sr-only">Memuat</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 text-xs text-[#5F7082] dark:text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} TPQ Ulul Albab · Yayasan Adrikma Ulul Albab</span>
        <span className="font-arabic text-base text-[#2F5D7C] dark:text-[#F3C794]">
          خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ
        </span>
      </footer>
    </div>
  );
}
