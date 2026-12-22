import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildWhatsAppReportMessage, buildWhatsAppUrl, normalizeWaPhone } from '../lib/format';
import type { Setoran } from '../types';

interface WhatsAppModalProps {
  record: Setoran | null;
  onClose: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function WhatsAppModal({ record, onClose, onToast }: WhatsAppModalProps) {
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (record) {
      setMessage(buildWhatsAppReportMessage(record));
      setCopied(false);
    }
  }, [record]);

  if (!record) return null;

  const normalizedPhone = normalizeWaPhone(record.no_wa_wali);
  const waHref = buildWhatsAppUrl(record.no_wa_wali, message);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onToast('success', 'Pesan laporan berhasil disalin ke clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('error', 'Tidak dapat menyalin otomatis. Silakan salin manual.');
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wa-modal-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1E293B] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
          <div>
            <h2 id="wa-modal-title" className="text-lg font-bold tracking-tight">
              Kirim Laporan ke WA Ortu
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Tujuan: {record.nama_wali} · +{normalizedPhone || '-'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal WhatsApp"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="wa-message-preview" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Pratinjau Pesan (dapat disesuaikan sebelum dikirim)
            </label>
            <textarea
              id="wa-message-preview"
              rows={12}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#0F172A] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2F5D7C]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Tersalin' : 'Salin Pesan'}
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5D7C] hover:bg-[#1E3A52] text-white text-sm font-semibold transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Buka WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
