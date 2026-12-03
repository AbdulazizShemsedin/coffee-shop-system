'use client';

import { useRouter } from 'next/navigation';
import { SessionExceptionScreen } from '@/components/sessions/SessionExceptionScreen';

export default function SessionEndedPage() {
  const router = useRouter();
  return (
    <SessionExceptionScreen
      variant="ENDED"
      onBack={() => router.push('/')}
    />
  );
}
