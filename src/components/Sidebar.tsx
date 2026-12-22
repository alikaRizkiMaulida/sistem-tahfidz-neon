import {
  BookMarked,
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Moon,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { getRoleLabel } from '../lib/format';
import type { ActiveTab, User } from '../types';
import { ArabesqueDivider, RubElHizbEmblem } from './IslamicDecor';

const SIDEBAR_TILE_IMAGE = '/src/assets/images/mosque_arabesque_motif_1797921877907.jpg';

interface SidebarProps {
  user: User;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function Sidebar({
  user,
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  isDark,
  onToggleTheme,
  onLogout,
}: SidebarProps) {
  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard; show: boolean }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard, show: true },
    { id: 'setoran', label: 'Riwayat Setoran', icon: ClipboardList, show: true },
    {
      id: 'santri',
      label: user.role === 'ortu' ? 'Profil Anak' : 'Data Santri',
      icon: Users,
      show: true,
    },
    { id: 'surah', label: 'Master Surat', icon: BookMarked, show: true },
    { id: 'users', label: 'Kelola Akun', icon: UserCog, show: user.role === 'admin' },
  ];

  const handleSelect = (tab: ActiveTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-[#162235] border-r border-[#DDE4EC] dark:border-[#26364D]">
      {/* Ornate Islamic Brand Header using generated arabesque tilework */}
      <div className="relative px-5 py-6 overflow-hidden bg-[#1E3A52] text-white shrink-0">
        <img
          src={SIDEBAR_TILE_IMAGE}
          alt="Motif keramik geometris Islami TPQ Ulul Albab"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A52]/90 via-[#1E3A52]/75 to-[#2F5D7C]/85" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 rounded-xl bg-[#0C1524]/45 border border-[#E89B5B]/55 text-[#F3C794] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold tracking-tight text-white truncate">
                TPQ Ulul Albab
              </p>
              <p className="font-arabic text-sm text-[#F3C794] leading-none mt-0.5 truncate" dir="rtl">
                تَحْفِيظُ الْقُرْآن
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-200 hover:text-white cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="relative z-10 mt-4 flex items-center justify-between text-[11px] text-slate-200/90">
          <span>Yayasan Adrikma</span>
          <RubElHizbEmblem className="w-4 h-4 text-[#E89B5B]" spin />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-[#E89B5B] to-transparent"
        />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="Menu utama">
        {navItems
          .filter((item) => item.show)
          .map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#1E3A52] to-[#2F5D7C] text-white shadow-sm'
                    : 'text-[#5F7082] dark:text-[#94A3B8] hover:bg-slate-100/90 dark:hover:bg-[#1E3A52]/50 hover:text-[#1E3A52] dark:hover:text-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F3C794]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

        <div className="pt-6 px-2">
          <ArabesqueDivider />
          <p className="mt-3 font-arabic text-center text-base text-[#2F5D7C] dark:text-[#F3C794] leading-relaxed" dir="rtl">
            وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا
          </p>
          <p className="mt-1 text-center text-[11px] text-[#5F7082] dark:text-[#94A3B8]">
            &ldquo;Bacalah Al-Qur&apos;an dengan tartil.&rdquo; · QS. Al-Muzzammil: 4
          </p>
        </div>
      </nav>

      {/* Bottom Profile & Controls */}
      <div className="p-4 border-t border-[#DDE4EC] dark:border-[#26364D] space-y-3 bg-slate-50/70 dark:bg-[#0F1A2C]/60">
        <div className="px-1">
          <p className="text-sm font-semibold text-[#1E293B] dark:text-[#F1F5F9] truncate">
            {user.nama_lengkap}
          </p>
          <p className="text-xs text-[#5F7082] dark:text-[#94A3B8] truncate">
            {getRoleLabel(user.role)} · @{user.username}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162235] text-xs font-medium text-[#1E293B] dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E89B5B]" /> : <Moon className="w-3.5 h-3.5 text-[#2F5D7C]" />}
            {isDark ? 'Terang' : 'Gelap'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162235] text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  );
}
