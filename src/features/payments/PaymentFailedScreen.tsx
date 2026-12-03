'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Coffee, ReceiptText, RefreshCw, Unplug } from 'lucide-react';
import { SessionGate } from '@/components/sessions/SessionGate';
import { useBillSummary } from '@/hooks/use-bill-summary';
import { STATE_ILLUSTRATION_MAP } from '@/lib/assets/catalog-assets';
import { formatEtb } from '@/lib/formatting/currency';
import { useCafeStore } from '@/store/cafe-store';

export function PaymentFailedScreen() {
  const router = useRouter();
  const session = useCafeStore((s) => s.session);
  const lastPaymentAttempt = useCafeStore((s) => s.lastPaymentAttempt);
  const isProcessingPayment = useCafeStore((s) => s.isProcessingPayment);
  const submitPayment = useCafeStore((s) => s.submitPayment);
  const bill = useBillSummary();

  const isDefinitiveFailure = lastPaymentAttempt?.isDefinitiveFailure ?? true;
  const statusLabel =
    lastPaymentAttempt?.failureReason ?? 'Digital gateway timed out';

  const handleRetry = async () => {
    const res = await submitPayment({ simulateOutcome: 'SUCCESS' });
    if (res.ok) {
      router.push('/bill');
    }
  };

  return (
    <SessionGate>
      <div
        data-testid="payment-failed-screen"
        className="flex min-h-[100dvh] flex-col bg-[#FAF7F2]"
      >
        {/* Top Navigation */}
        <header className="flex items-center gap-3 border-b border-[#EFE8DE] bg-white/80 px-4 py-3.5 safe-pt">
          <Link
            href="/bill"
            aria-label="Back to Bill Overview"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1512] hover:bg-[#F3ECE2]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-sm font-bold tracking-tight text-[#1C1512]">
            Payment Failed
          </h1>
        </header>

        <main className="flex flex-1 flex-col items-center px-5 pt-4 pb-8 text-center">
          {/* Status Indicator Card */}
          <div className="flex w-full items-center gap-2 rounded-xl border border-[#EAE2D7] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#1C1512] shadow-2xs">
            <Unplug className="h-4 w-4 shrink-0 text-[#B83A3A]" aria-hidden="true" />
            <span>{statusLabel}</span>
          </div>

          <div className="relative mt-6 h-44 w-56">
            <Image
              src={STATE_ILLUSTRATION_MAP.paymentFailed}
              alt="Disconnected payment terminal cable illustration"
              fill
              sizes="224px"
              className="object-contain"
              priority
            />
          </div>

          <h2 className="mt-4 max-w-[260px] text-[24px] leading-tight font-bold tracking-tight text-[#1C1512]">
            The Payment Didn&apos;t Go Through
          </h2>

          <p className="mt-2.5 max-w-[290px] text-xs leading-relaxed text-[#6F635B]">
            {isDefinitiveFailure
              ? "Don't worry nothing was charged to your account. You can retry digital payment or settle conveniently at the counter."
              : 'Your payment status is pending verification with the provider. Please reconcile before retrying or settle at the counter.'}
          </p>

          {/* Table Information Card */}
          <div className="mt-6 flex w-full items-center justify-between rounded-2xl bg-[#EFE9DF]/80 px-4 py-3 text-left">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1C1512] shadow-2xs">
                <Coffee className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-[#1C1512]">
                Table {session.tableNumber}
              </span>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-medium text-[#6F635B]">Balance Due</p>
              <p
                data-testid="failed-outstanding-balance"
                className="text-sm font-bold text-[#1C1512] tabular-nums"
              >
                {formatEtb(bill.outstandingMinor)}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessingPayment || bill.outstandingMinor <= 0}
            onClick={() => void handleRetry()}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2B1C16] px-6 text-sm font-semibold text-white shadow-md disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>
              {isProcessingPayment ? 'Retrying Payment...' : 'Try Payment Again'}
            </span>
          </button>

          <Link
            href="/bill"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F635B] hover:text-[#1C1512]"
          >
            <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Bill Overview</span>
          </Link>
        </main>
      </div>
    </SessionGate>
  );
}
