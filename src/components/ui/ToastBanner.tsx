'use client';

import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useEffect } from 'react';
import { useCafeStore } from '@/store/cafe-store';

export function ToastBanner() {
  const toast = useCafeStore((s) => s.toast);
  const dismissToast = useCafeStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 3600);
    return () => clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) return null;

  const styles =
    toast.tone === 'error'
      ? 'bg-[#FDF0F0] border-[#F3C8C8] text-[#8F2828]'
      : toast.tone === 'success'
        ? 'bg-[#EAF4EE] border-[#BEE0CB] text-[#1D5436]'
        : 'bg-[#1C1512] border-[#332722] text-[#FAF7F2]';

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'success'
        ? CheckCircle2
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 z-[70] w-[calc(100%-1.5rem)] max-w-[432px] -translate-x-1/2"
    >
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 shadow-lg backdrop-blur-sm ${styles}`}
      >
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="flex-1 text-xs font-medium leading-relaxed">{toast.text}</p>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="rounded-full p-0.5 opacity-70 hover:opacity-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
