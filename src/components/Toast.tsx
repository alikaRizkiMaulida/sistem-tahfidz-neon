import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useEffect } from 'react';

export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      className="no-print fixed bottom-4 right-4 z-[80] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), 4200);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const icon =
    toast.type === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
    ) : toast.type === 'error' ? (
      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
    ) : (
      <Info className="w-4 h-4 text-[#2F5D7C] dark:text-[#7BB0D4] shrink-0" />
    );

  const ringClass =
    toast.type === 'success'
      ? 'border-emerald-200 dark:border-emerald-800/80'
      : toast.type === 'error'
        ? 'border-rose-200 dark:border-rose-800/80'
        : 'border-slate-200 dark:border-slate-700';

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start gap-3 rounded-lg border ${ringClass} bg-white dark:bg-[#1E293B] px-4 py-3 text-sm text-[#1E293B] dark:text-[#F1F5F9] shadow-md transition-all`}
    >
      <div className="mt-0.5">{icon}</div>
      <p className="flex-1 leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Tutup notifikasi"
        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
