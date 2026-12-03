import { Suspense } from 'react';
import { MenuScreen } from '@/features/menu/MenuScreen';

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF7F2] text-sm text-[#6F635B]">
          Loading Buna House menu...
        </div>
      }
    >
      <MenuScreen />
    </Suspense>
  );
}
