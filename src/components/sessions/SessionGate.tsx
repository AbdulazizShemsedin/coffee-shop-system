'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useCafeStore } from '@/store/cafe-store';
import { SessionExceptionScreen } from './SessionExceptionScreen';

export function SessionGate({ children }: { children: React.ReactNode }) {
  const hydrated = useCafeStore((s) => s.hydrated);
  const apiError = useCafeStore((s) => s.apiError);
  const sessionStatus = useCafeStore((s) => s.session.status);
  const initialize = useCafeStore((s) => s.initialize);

  if (!hydrated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF7F2] px-6">
        <p className="text-xs font-medium text-[#6F635B]">
          Loading Buna House table session...
        </p>
      </div>
    );
  }

  if (apiError) {
    return (
      <div
        role="alert"
        data-testid="backend-error-screen"
        className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF0F0] text-[#B83A3A]">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-[#1C1512]">
          Unable to Connect to Buna House
        </h1>
        <p className="mt-2 max-w-[300px] text-xs leading-relaxed text-[#6F635B]">
          {apiError}
        </p>
        <button
          type="button"
          onClick={() => void initialize()}
          className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#241610] px-5 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Connection
        </button>
      </div>
    );
  }

  if (
    sessionStatus === 'INVALID_QR' ||
    sessionStatus === 'EXPIRED' ||
    sessionStatus === 'ENDED'
  ) {
    return <SessionExceptionScreen variant={sessionStatus} />;
  }

  return <>{children}</>;
}
