import { Suspense } from 'react';
import { ReadScreen } from '@/features/content/ReadScreen';

export default function ReadPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF7F2] text-sm text-[#6F635B]">
          Loading Buna House gazettes...
        </div>
      }
    >
      <ReadScreen />
    </Suspense>
  );
}
