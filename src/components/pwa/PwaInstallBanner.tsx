'use client';

import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const wasDismissed =
      window.sessionStorage.getItem('buna-pwa-banner-dismissed') === 'true';

    if (isStandalone || wasDismissed) {
      setDismissed(true);
      return;
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window);
    if (isIos) {
      setShowIosGuide(true);
      setDismissed(false);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || (!deferredPrompt && !showIosGuide)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem('buna-pwa-banner-dismissed', 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div className="border-b border-[#EAE2D7] bg-[#F6EFE6] px-4 py-2.5 text-xs text-[#1C1512]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F3D2E] text-[#F7EFE6]">
            {showIosGuide ? (
              <Share className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
          </div>
          <p className="truncate font-medium">
            {showIosGuide
              ? 'Tap Share → Add to Home Screen for app mode'
              : 'Install Buna House for instant table ordering'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={async () => {
                await deferredPrompt.prompt();
                await deferredPrompt.userChoice;
                setDeferredPrompt(null);
                setDismissed(true);
              }}
              className="rounded-full bg-[#1C1512] px-3 py-1 text-[11px] font-semibold text-white"
            >
              Install
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install prompt"
            className="rounded-full p-1 text-[#6F635B] hover:text-[#1C1512]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
