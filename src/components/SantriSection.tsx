import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { createSantri, deleteSantri, updateSantri } from '../lib/api';
import type { KelasSantri, Santri, User } from '../types';

interface SantriSectionProps {
  user: User;
  santriList: Santri[];
  usersList: User[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

const KELAS_OPTIONS: KelasSantri[] = ["Pra-Iqro'", "Iqro' 1–3", "Iqro' 4–6 & Tahfidz"];

export function SantriSection({
  user,
  santriList,
  usersList,
  loading,
  onRefresh,
  onToast,
}: SantriSectionProps) {
  const [filterKelas, setFilterKelas] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Santri | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [nis, setNis] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [kelas, setKelas] = useState<KelasSantri>("Iqro' 1–3");
  const [targetJuz, setTargetJuz] = useState(1.0);
  const [namaWali, setNamaWali] = useState('');
  const [noWaWali, setNoWaWali] = useState('');
  const [waliUserId, setWaliUserId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const isAdmin = user.role === 'admin';
  const ortuUsers = usersList.filter((u) => u.role === 'ortu');
  const filtered = filterKelas
    ? santriList.filter((s) => s.kelas === filterKelas)
    : santriList;

  function openCreate() {
    setEditing(null);
    setNis('');
    setNamaLengkap('');
    setKelas("Iqro' 1–3");
    setTargetJuz(1.0);
    setNamaWali('');
    setNoWaWali('');
    setWaliUserId('');
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(item: Santri) {
    setEditing(item);
    setNis(item.nis);
    setNamaLengkap(item.nama_lengkap);
    setKelas(item.kelas);
    setTargetJuz(item.target_juz);
    setNamaWali(item.nama_wali);
    setNoWaWali(item.no_wa_wali);
    setWaliUserId(item.wali_user_id ? String(item.wali_user_id) : '');
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const payload = {
      nis: nis.trim(),
      nama_lengkap: namaLengkap.trim(),
      kelas,
      target_juz: Number(targetJuz),
      nama_wali: namaWali.trim(),
      no_wa_wali: noWaWali.trim(),
      wali_user_id: waliUserId ? Number(waliUserId) : null,
    };
    try {
      if (editing) {
        await updateSantri(editing.id, payload);
        onToast('success', `Data santri ${payload.nama_lengkap} diperbarui.`);
      } else {
        await createSantri(payload);
        onToast('success', `Santri ${payload.nama_lengkap} berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan data santri.';
      setFormError(msg);
      onToast('error', msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteSantri(id);
      onToast('success', 'Data santri berhasil dihapus.');
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal menghapus santri.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {user.role === 'ortu' ? 'Data terhubung ke akun Anda' : `${filtered.length} santri terdaftar`}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#1E3A52] dark:text-slate-50">
            {user.role === 'ortu' ? 'Profil Hafalan Ananda' : 'Data Santri TPQ Ulul Albab'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user.role !== 'ortu' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setFilterKelas('')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  filterKelas === ''
                    ? 'bg-white dark:bg-[#1E293B] text-[#1E293B] dark:text-slate-100 shadow-sm'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Semua
              </button>
              {KELAS_OPTIONS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilterKelas(k)}
                  className={`hidden sm:inline-block px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    filterKelas === k
                      ? 'bg-white dark:bg-[#1E293B] text-[#1E293B] dark:text-slate-100 shadow-sm'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Santri
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-200/70 dark:bg-slate-800/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1E293B] p-12 text-center space-y-2">
          <p className="text-base font-semibold">Belum ada data santri</p>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {user.role === 'ortu'
              ? 'Akun Anda belum dihubungkan dengan profil santri. Hubungi Admin TPQ.'
              : 'Tambahkan santri baru untuk mulai mencatat setoran tahfidz.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const targetAyat = Math.max(1, s.target_juz * 564);
            const pct = Math.min(100, Math.round(((s.total_ayat_ziyadah ?? 0) / targetAyat) * 100));
            return (
              <article
                key={s.id}
                className="relative rounded-xl border border-[#DDE4EC] dark:border-[#26364D] hover:border-[#E89B5B] dark:hover:border-[#E89B5B]/80 bg-white dark:bg-[#162235] p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md overflow-hidden animate-fade-up"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#1E3A52] via-[#E89B5B]/75 to-[#2F5D7C]"
                />
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {s.nis} · {s.kelas}
                      </p>
                      <h3 className="mt-1 text-base font-bold tracking-tight truncate">
                        {s.nama_lengkap}
                      </h3>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          aria-label={`Ubah ${s.nama_lengkap}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#2F5D7C] dark:hover:text-[#7BB0D4] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === s.id ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(s.id)}
                            className="px-2 py-1 text-xs font-semibold rounded bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(s.id)}
                            aria-label={`Hapus ${s.nama_lengkap}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 grid grid-cols-3 gap-2 text-center border-t border-slate-100 dark:border-slate-700/60">
                    <div>
                      <p className="text-lg font-bold tabular-nums text-[#1E3A52] dark:text-[#F3C794]">
                        {(s.rata_rata_nilai ?? 0).toFixed(1)}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Rata-rata</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold tabular-nums text-[#1E3A52] dark:text-slate-100">
                        {s.total_setoran ?? 0}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Setoran</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold tabular-nums text-[#1E3A52] dark:text-slate-100">
                        {s.surah_lancar_count ?? 0}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Surat Lancar</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B] dark:text-[#94A3B8]">
                        Target {s.target_juz} Juz
                      </span>
                      <span className="font-semibold tabular-nums">
                        {s.total_ayat_ziyadah ?? 0} ayat ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2F5D7C] to-[#E89B5B] progress-shimmer transition-all duration-700"
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                    Wali: <span className="font-medium text-[#1E293B] dark:text-slate-200">{s.nama_wali}</span>
                    {s.no_wa_wali ? ` · +${s.no_wa_wali}` : ''}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Santri */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-bold">{editing ? 'Ubah Data Santri' : 'Tambah Santri Baru'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    NIS
                  </label>
                  <input
                    required
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="TPQ-2025-007"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Target Juz
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="30"
                    required
                    value={targetJuz}
                    onChange={(e) => setTargetJuz(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  Nama Lengkap Santri
                </label>
                <input
                  required
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  Kelas
                </label>
                <select
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value as KelasSantri)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm"
                >
                  {KELAS_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Nama Wali
                  </label>
                  <input
                    required
                    value={namaWali}
                    onChange={(e) => setNamaWali(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    No. WA Wali (format 628...)
                  </label>
                  <input
                    required
                    value={noWaWali}
                    onChange={(e) => setNoWaWali(e.target.value)}
                    placeholder="6281234567890"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  Hubungkan ke Akun Orang Tua (opsional)
                </label>
                <select
                  value={waliUserId}
                  onChange={(e) => setWaliUserId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0F172A] text-sm"
                >
                  <option value="">Belum dihubungkan</option>
                  {ortuUsers.map((u) => (
                    <option key={u.id} value={String(u.id)}>
                      {u.nama_lengkap} (@{u.username})
                    </option>
                  ))}
                </select>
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
