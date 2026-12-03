'use client';

import { useRouter } from 'next/navigation';
import { SessionExceptionScreen } from '@/components/sessions/SessionExceptionScreen';

export default function InvalidQrPage() {
  const router = useRouter();
  return (
    <SessionExceptionScreen
      variant="INVALID_QR"
      onBack={() => router.push('/')}
    />
  );
}
