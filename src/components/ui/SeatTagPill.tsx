'use client';

import { SEAT_COLOR_META } from '@/styles/tokens';
import { SeatColor } from '@/types/domain';

interface SeatTagPillProps {
  seat: SeatColor;
  showSuffix?: boolean;
  size?: 'sm' | 'md';
}

export function SeatTagPill({
  seat,
  showSuffix = false,
  size = 'sm',
}: SeatTagPillProps) {
  const meta = SEAT_COLOR_META[seat];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
      style={{ backgroundColor: meta.bgColor, color: meta.textColor }}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: meta.dotColor }}
        aria-hidden="true"
      />
      <span>{showSuffix ? `${meta.label} Tag` : meta.label}</span>
    </span>
  );
}
