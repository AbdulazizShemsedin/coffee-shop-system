'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export function ServiceWorkerRegister() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      process.env.NODE_ENV === 'test'
    ) {
      return;
    }

    let isMounted = true;

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        if (!isMounted) return;

        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (
              newWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              setWaitingWorker(newWorker);
            }
          });
        });
      } catch {
        // Silent fallback in unsupported private modes
      }
    };

    void registerSw();

    return () => {
      isMounted = false;
    };
  }, []);

  if (!waitingWorker) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[420px] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl bg-[#0F3D2E] px-4 py-2.5 text-xs text-[#FAF7F2] shadow-lg"
    >
      <span>A newer Buna House menu version is ready.</span>
      <button
        type="button"
        onClick={() => {
          waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          window.location.reload();
        }}
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7EFE6] px-3 py-1 font-bold text-[#0F3D2E]"
      >
        <RefreshCw className="h-3 w-3" />
        Update
      </button>
    </div>
  );
}
