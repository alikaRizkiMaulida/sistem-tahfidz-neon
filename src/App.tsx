import { Menu } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { LoginView } from './components/LoginView';
import { OverviewSection } from './components/OverviewSection';
import { PrintReportModal } from './components/PrintReportModal';
import { SantriSection } from './components/SantriSection';
import { SetoranFormModal } from './components/SetoranFormModal';
import { SetoranTableSection } from './components/SetoranTableSection';
import { Sidebar } from './components/Sidebar';
import { SurahSection } from './components/SurahSection';
import { ToastContainer, type ToastItem } from './components/Toast';
import { UsersSection } from './components/UsersSection';
import { WhatsAppModal } from './components/WhatsAppModal';
import {
  ApiError,
  deleteSetoran,
  downloadCsvExport,
  fetchAppMode,
  fetchSantri,
  fetchSetoran,
  fetchStats,
  fetchSurah,
  fetchUsers,
  logout,
  setAuthToken,
} from './lib/api';
import { getRoleLabel } from './lib/format';
import type {
  ActiveTab,
  AppModeConfig,
  JenisSetoran,
  Santri,
  Setoran,
  StatsData,
  StatusLulus,
  Surah,
  User,
} from './types';

let toastCounter = 1;

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('tpq_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [modeConfig, setModeConfig] = useState<AppModeConfig | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState<StatsData | null>(null);
  const [santriList, setSantriList] = useState<Santri[]>([]);
  const [surahList, setSurahList] = useState<Surah[]>([]);
  const [setoranList, setSetoranList] = useState<Setoran[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);

  const [loadingCore, setLoadingCore] = useState(false);
  const [loadingSetoran, setLoadingSetoran] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // Filter state
  const [filterSantriId, setFilterSantriId] = useState('');
  const [filterJenis, setFilterJenis] = useState<'' | JenisSetoran>('');
  const [filterStatus, setFilterStatus] = useState<'' | StatusLulus>('');
  const [filterTanggal, setFilterTanggal] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [setoranModalOpen, setSetoranModalOpen] = useState(false);
  const [waRecord, setWaRecord] = useState<Setoran | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = toastCounter++;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme to both [data-theme="dark"] and .dark class
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('tpq_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Load app mode on boot
  useEffect(() => {
    fetchAppMode()
      .then(setModeConfig)
      .catch(() => {
        setModeConfig({ mode: 'preview', preview_enabled: false, preview_accounts: [] });
      });
  }, []);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        setAuthToken(null);
        setUser((prev) => {
          if (prev !== null) {
            pushToast('error', 'Sesi Anda telah berakhir. Silakan masuk kembali.');
          }
          return null;
        });
        return true;
      }
      return false;
    },
    [pushToast]
  );

  const loadCoreData = useCallback(
    async (activeUser: User) => {
      setLoadingCore(true);
      setErrorBanner('');
      try {
        const [statsRes, santriRes, surahRes] = await Promise.all([
          fetchStats(),
          fetchSantri(),
          fetchSurah(),
        ]);
        setStats(statsRes);
        setSantriList(santriRes);
        setSurahList(surahRes);
        if (activeUser.role === 'admin') {
          const usersRes = await fetchUsers();
          setUsersList(usersRes);
        } else {
          setUsersList([]);
        }
      } catch (err) {
        if (!handleAuthError(err)) {
          const msg = err instanceof Error ? err.message : 'Gagal memuat data dashboard.';
          setErrorBanner(msg);
          pushToast('error', msg);
        }
      } finally {
        setLoadingCore(false);
      }
    },
    [handleAuthError, pushToast]
  );

  const loadSetoranData = useCallback(async () => {
    if (!user) return;
    setLoadingSetoran(true);
    try {
      const data = await fetchSetoran({
        santri_id: filterSantriId,
        jenis: filterJenis,
        status: filterStatus,
        tanggal: filterTanggal,
        search: searchQuery,
      });
      setSetoranList(data);
    } catch (err) {
      if (!handleAuthError(err)) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat riwayat setoran.';
        pushToast('error', msg);
      }
    } finally {
      setLoadingSetoran(false);
    }
  }, [user, filterSantriId, filterJenis, filterStatus, filterTanggal, searchQuery, handleAuthError, pushToast]);

  useEffect(() => {
    if (!user) return;
    loadCoreData(user);
  }, [user, loadCoreData]);

  useEffect(() => {
    if (!user) return;
    const t = window.setTimeout(() => {
      loadSetoranData();
    }, searchQuery ? 200 : 0);
    return () => window.clearTimeout(t);
  }, [user, loadSetoranData, searchQuery]);

  async function handleLogout() {
    await logout();
    setUser(null);
    setActiveTab('overview');
    setStats(null);
    setSantriList([]);
    setSetoranList([]);
    setUsersList([]);
    pushToast('info', 'Anda telah keluar dari sistem.');
  }

  async function handleDeleteSetoran(id: number) {
    try {
      await deleteSetoran(id);
      pushToast('success', 'Data setoran berhasil dihapus.');
      await Promise.all([loadSetoranData(), user ? loadCoreData(user) : Promise.resolve()]);
    } catch (err) {
      if (!handleAuthError(err)) {
        pushToast('error', err instanceof Error ? err.message : 'Gagal menghapus setoran.');
      }
    }
  }

  async function handleExportCsv() {
    try {
      await downloadCsvExport();
      pushToast('success', 'File CSV rekap tahfidz berhasil diunduh.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal mengekspor CSV.');
    }
  }

  function handleResetFilters() {
    setFilterSantriId('');
    setFilterJenis('');
    setFilterStatus('');
    setFilterTanggal('');
    setSearchQuery('');
  }

  if (!user) {
    return (
      <>
        <LoginView
          modeConfig={modeConfig}
          isDark={isDark}
          onToggleTheme={() => setIsDark((v) => !v)}
          onAuthenticated={(u) => {
            setModeConfig((prev) => (prev ? { ...prev, needs_setup: false } : prev));
            setActiveTab('overview');
            setUser(u);
          }}
          onToast={pushToast}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const pageTitleMap: Record<ActiveTab, string> = {
    overview: 'Ringkasan',
    setoran: 'Riwayat Setoran',
    santri: user.role === 'ortu' ? 'Profil Anak' : 'Data Santri',
    surah: 'Master Surat',
    users: 'Kelola Akun',
  };

  return (
    <div className="min-h-screen flex islamic-lattice-bg text-[#1E293B] dark:text-[#F1F5F9]">
      <Sidebar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((v) => !v)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-[#DDE4EC] dark:border-[#26364D] bg-white/90 dark:bg-[#162235]/90 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#64748B] hover:text-[#1E293B] dark:hover:text-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="text-[#64748B] dark:text-[#94A3B8] hidden sm:inline whitespace-nowrap">
                Tahfidz TPQ Ulul Albab
              </span>
              <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">/</span>
              <span className="font-semibold truncate">{pageTitleMap[activeTab]}</span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-xs sm:text-sm font-semibold leading-tight truncate max-w-[180px] sm:max-w-none">
              {user.nama_lengkap}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-tight">
              {getRoleLabel(user.role)}
            </p>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {errorBanner && (
            <div
              role="alert"
              className="no-print mb-5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300 flex items-center justify-between gap-4"
            >
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => loadCoreData(user)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                Coba lagi
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewSection
              user={user}
              stats={stats}
              recentSetoran={setoranList}
              loading={loadingCore}
              isDark={isDark}
              onOpenNewSetoran={() => setSetoranModalOpen(true)}
              onOpenPrintReport={() => setPrintOpen(true)}
              onOpenWhatsApp={(item) => setWaRecord(item)}
              onGoToSetoran={() => setActiveTab('setoran')}
            />
          )}

          {activeTab === 'setoran' && (
            <SetoranTableSection
              user={user}
              records={setoranList}
              santriList={santriList}
              loading={loadingSetoran}
              filterSantriId={filterSantriId}
              filterJenis={filterJenis}
              filterStatus={filterStatus}
              filterTanggal={filterTanggal}
              searchQuery={searchQuery}
              onChangeSantriId={setFilterSantriId}
              onChangeJenis={setFilterJenis}
              onChangeStatus={setFilterStatus}
              onChangeTanggal={setFilterTanggal}
              onChangeSearch={setSearchQuery}
              onResetFilters={handleResetFilters}
              onOpenNewSetoran={() => setSetoranModalOpen(true)}
              onOpenWhatsApp={(item) => setWaRecord(item)}
              onOpenPrintReport={() => setPrintOpen(true)}
              onExportCsv={handleExportCsv}
              onDeleteSetoran={handleDeleteSetoran}
            />
          )}

          {activeTab === 'santri' && (
            <SantriSection
              user={user}
              santriList={santriList}
              usersList={usersList}
              loading={loadingCore}
              onRefresh={() => loadCoreData(user)}
              onToast={pushToast}
            />
          )}

          {activeTab === 'surah' && (
            <SurahSection
              user={user}
              surahList={surahList}
              loading={loadingCore}
              onRefresh={() => loadCoreData(user)}
              onToast={pushToast}
            />
          )}

          {activeTab === 'users' && user.role === 'admin' && (
            <UsersSection
              currentUser={user}
              usersList={usersList}
              loading={loadingCore}
              onRefresh={() => loadCoreData(user)}
              onToast={pushToast}
            />
          )}
        </main>

        <footer className="no-print px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200 dark:border-slate-800 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center justify-between gap-2">
          <span>TPQ Ulul Albab · Yayasan Adrikma Ulul Albab, Cileungsi - Bogor</span>
          <span>Tahun Ajaran {new Date().getFullYear()}</span>
        </footer>
      </div>

      {/* Modals */}
      <SetoranFormModal
        open={setoranModalOpen}
        santriList={santriList}
        surahList={surahList}
        onClose={() => setSetoranModalOpen(false)}
        onSaved={async () => {
          await Promise.all([loadSetoranData(), loadCoreData(user)]);
        }}
        onOpenWhatsApp={(item) => setWaRecord(item)}
        onToast={pushToast}
      />

      <WhatsAppModal
        record={waRecord}
        onClose={() => setWaRecord(null)}
        onToast={pushToast}
      />

      <PrintReportModal
        open={printOpen}
        user={user}
        stats={stats}
        records={setoranList}
        onClose={() => setPrintOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
