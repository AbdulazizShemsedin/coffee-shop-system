'use client';

import { ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCafeStore } from '@/store/cafe-store';

interface SubPageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}

export function SubPageHeader({
  title,
  subtitle = 'BUNA HOUSE',
  backHref,
  onBack,
  rightSlot,
}: SubPageHeaderProps) {
  const router = useRouter();
  const tableNumber = useCafeStore((s) => s.session.tableNumber);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backHref) {
      router.push(backHref);
      return;
    }
    router.back();
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#EFE8DE] bg-[#FAF7F2] px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAE2D7] bg-white text-[#1C1512] shadow-xs transition-transform active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-bold tracking-tight text-[#1C1512]">
            {title}
          </h1>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#8D8179] uppercase">
            {subtitle}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {rightSlot}
        <span className="rounded-full border border-[#EAE2D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1512]">
          Table {tableNumber}
        </span>
      </div>
    </header>
  );
}
