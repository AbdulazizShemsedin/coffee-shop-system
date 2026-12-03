'use client';

import { Info, PauseCircle } from 'lucide-react';
import Link from 'next/link';

interface PausedOrderingBannerProps {
  compact?: boolean;
}

export function PausedOrderingBanner({ compact = false }: PausedOrderingBannerProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      data-testid="ordering-paused-banner"
      className="rounded-[20px] bg-[#2B1C16] px-4 py-3.5 text-[#FAF7F2] shadow-md"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F3C6B4]">
          <PauseCircle className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-white">
              Ordering is paused
            </h2>
            <span className="rounded-full bg-[#4A332B] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F7D7C9] uppercase">
              BILL REQUESTED
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#E3D5CC]">
            Your table asked for the bill, so ordering is paused.
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#D5C3B8]">
              <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ask the staff to reopen your table tab</span>
            </p>
            {!compact && (
              <Link
                href="/bill"
                className="text-[11px] font-semibold text-[#F7EFE6] underline underline-offset-2"
              >
                View Bill →
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
