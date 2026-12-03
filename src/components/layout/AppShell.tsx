'use client';

import { WifiOff } from 'lucide-react';
import { useEffect } from 'react';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useCafeStore } from '@/store/cafe-store';
import { ToastBanner } from '@/components/ui/ToastBanner';
import { SimulationDrawer } from '@/components/dev/SimulationDrawer';
import { PwaInstallBanner } from '@/components/pwa/PwaInstallBanner';
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister';

export function AppShell({ children }: { children: React.ReactNode }) {
  const initialize = useCafeStore((s) => s.initialize);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-[460px] bg-[#FAF7F2] shadow-xl sm:border-x sm:border-[#E5DDD0]">
      <ServiceWorkerRegister />
      <ToastBanner />
      <SimulationDrawer />
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-[#2A1A14] px-4 py-2 text-xs font-medium text-[#FAF7F2]"
        >
          <WifiOff className="h-3.5 w-3.5 text-[#F3C6B4]" aria-hidden="true" />
          <span>
            Offline mode — browsing cached menu &amp; cart. Sending orders or paying
            requires connection.
          </span>
        </div>
      )}
      <PwaInstallBanner />
      {children}
    </div>
  );
}
