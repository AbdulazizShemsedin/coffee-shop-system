'use client';

import { useMemo } from 'react';
import { calculateBillSummary } from '@/features/billing/calculator';
import { useCafeStore } from '@/store/cafe-store';
import { BillSummary } from '@/types/domain';

export function useBillSummary(): BillSummary {
  const session = useCafeStore((s) => s.session);
  const orders = useCafeStore((s) => s.orders);
  const paymentAttempts = useCafeStore((s) => s.paymentAttempts);
  const billingMode = useCafeStore((s) => s.billingMode);
  const selectedBillSeats = useCafeStore((s) => s.selectedBillSeats);
  const tipPercent = useCafeStore((s) => s.tipPercent);

  return useMemo(
    () =>
      calculateBillSummary({
        session,
        orders,
        payments: paymentAttempts,
        mode: billingMode,
        selectedSeats: selectedBillSeats,
        tipPercent,
      }),
    [session, orders, paymentAttempts, billingMode, selectedBillSeats, tipPercent],
  );
}
