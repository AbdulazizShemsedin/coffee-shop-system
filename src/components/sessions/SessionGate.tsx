'use client';

import { useCafeStore } from '@/store/cafe-store';
import { SessionExceptionScreen } from './SessionExceptionScreen';

export function SessionGate({ children }: { children: React.ReactNode }) {
  const sessionStatus = useCafeStore((s) => s.session.status);

  if (
    sessionStatus === 'INVALID_QR' ||
    sessionStatus === 'EXPIRED' ||
    sessionStatus === 'ENDED'
  ) {
    return <SessionExceptionScreen variant={sessionStatus} />;
  }

  return <>{children}</>;
}
