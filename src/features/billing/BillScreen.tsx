'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Info,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SubPageHeader } from '@/components/navigation/SubPageHeader';
import { SessionGate } from '@/components/sessions/SessionGate';
import { SeatTagPill } from '@/components/ui/SeatTagPill';
import { formatEtb } from '@/lib/formatting/currency';
import { useBillSummary } from '@/hooks/use-bill-summary';
import { useCafeStore } from '@/store/cafe-store';
import { SEAT_COLOR_META } from '@/styles/tokens';
import { PaymentMethod, TipPercent } from '@/types/domain';

const TIP_OPTIONS: TipPercent[] = [0, 10, 15, 20];

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  sublabel: string;
  icon: typeof Smartphone;
  defaultChannel: 'ONLINE' | 'COUNTER';
}> = [
  {
    id: 'TELEBIRR',
    label: 'Telebirr',
    sublabel: '*127#',
    icon: Smartphone,
    defaultChannel: 'ONLINE',
  },
  {
    id: 'CBE_BIRR',
    label: 'CBE Birr',
    sublabel: 'Bank',
    icon: Building2,
    defaultChannel: 'ONLINE',
  },
  {
    id: 'OTHER_QR',
    label: 'Other',
    sublabel: 'QR / Banks',
    icon: QrCode,
    defaultChannel: 'ONLINE',
  },
  {
    id: 'CASH',
    label: 'Cash',
    sublabel: 'Table / Counter',
    icon: Banknote,
    defaultChannel: 'COUNTER',
  },
];

export function BillScreen() {
  const router = useRouter();
  const session = useCafeStore((s) => s.session);
  const billingMode = useCafeStore((s) => s.billingMode);
  const selectedBillSeats = useCafeStore((s) => s.selectedBillSeats);
  const tipPercent = useCafeStore((s) => s.tipPercent);
  const selectedPaymentMethod = useCafeStore((s) => s.selectedPaymentMethod);
  const selectedPaymentChannel = useCafeStore((s) => s.selectedPaymentChannel);
  const paymentAvailability = useCafeStore((s) => s.paymentAvailability);
  const lastPaymentAttempt = useCafeStore((s) => s.lastPaymentAttempt);
  const isProcessingPayment = useCafeStore((s) => s.isProcessingPayment);

  const setBillingMode = useCafeStore((s) => s.setBillingMode);
  const toggleBillSeat = useCafeStore((s) => s.toggleBillSeat);
  const setTipPercent = useCafeStore((s) => s.setTipPercent);
  const setPaymentMethod = useCafeStore((s) => s.setPaymentMethod);
  const submitPayment = useCafeStore((s) => s.submitPayment);

  const [mockOutcome, setMockOutcome] = useState<
    'SUCCESS' | 'GATEWAY_TIMEOUT' | 'DECLINED'
  >('SUCCESS');
  const [receiptVisible, setReceiptVisible] = useState(false);

  const bill = useBillSummary();
  const isOnlineGatewayUnavailable =
    paymentAvailability === 'TEMPORARILY_UNAVAILABLE';
  const isOnlineMethodSelected = selectedPaymentChannel === 'ONLINE';
  const isOnlineActionBlocked = isOnlineGatewayUnavailable && isOnlineMethodSelected;

  const activeMethodMeta =
    PAYMENT_METHODS.find((m) => m.id === selectedPaymentMethod) ??
    PAYMENT_METHODS[0]!;

  const handleConfirmPay = async () => {
    const res = await submitPayment({
      simulateOutcome: selectedPaymentChannel === 'COUNTER' ? 'SUCCESS' : mockOutcome,
    });
    if (res.attempt?.status === 'FAILED') {
      router.push('/bill/failed');
      return;
    }
    if (res.ok && res.attempt) {
      setReceiptVisible(true);
    }
  };

  if (receiptVisible && lastPaymentAttempt?.status === 'SUCCESSFUL') {
    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
          <SubPageHeader
            title="Payment Receipt"
            onBack={() => setReceiptVisible(false)}
          />
          <main className="flex-1 space-y-4 px-4 pt-3">
            <section
              data-testid="payment-receipt-card"
              className="rounded-[26px] border border-[#BEE0CB] bg-white p-5 text-center shadow-sm"
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4EE] text-[#256D47]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <span className="mt-3 inline-block rounded-full bg-[#F6EFE6] px-3 py-1 text-[10px] font-bold tracking-wider text-[#6F635B] uppercase">
                SIMULATED PAYMENT CONFIRMATION
              </span>
              <h2 className="mt-2 font-serif-editorial text-2xl font-semibold text-[#1C1512]">
                Thank You, Table {session.tableNumber}
              </h2>
              <p className="mt-1 text-xs text-[#6F635B]">
                Demonstration receipt • Ref{' '}
                <span className="font-mono font-semibold text-[#1C1512]">
                  {lastPaymentAttempt.referenceCode}
                </span>
              </p>

              <div className="mt-5 space-y-2 rounded-2xl bg-[#FAF7F2] p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-[#6F635B]">Method</span>
                  <span className="font-bold text-[#1C1512]">
                    {lastPaymentAttempt.method} ({lastPaymentAttempt.channel})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F635B]">Items Settled</span>
                  <span className="font-semibold text-[#1C1512] tabular-nums">
                    {formatEtb(lastPaymentAttempt.subtotalMinor)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6F635B]">
                    Tip ({lastPaymentAttempt.tipPercent}%)
                  </span>
                  <span className="font-semibold text-[#1C1512] tabular-nums">
                    {formatEtb(lastPaymentAttempt.tipMinor)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#EAE2D7] pt-2 text-sm font-bold text-[#1C1512]">
                  <span>Total Paid</span>
                  <span className="tabular-nums">
                    {formatEtb(lastPaymentAttempt.totalMinor)}
                  </span>
                </div>
              </div>

              {bill.outstandingMinor > 0 ? (
                <div className="mt-4 rounded-2xl bg-[#FDF1ED] p-3 text-xs text-[#8E3E26]">
                  Remaining table balance for other seats:{' '}
                  <strong className="tabular-nums">
                    {formatEtb(bill.outstandingMinor)}
                  </strong>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl bg-[#EAF4EE] p-3 text-xs font-medium text-[#256D47]">
                  Full table balance is settled. We hope you enjoyed Buna House!
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2.5">
                {bill.outstandingMinor > 0 && (
                  <button
                    type="button"
                    onClick={() => setReceiptVisible(false)}
                    className="min-h-[46px] w-full rounded-full bg-[#1C1512] text-sm font-semibold text-white"
                  >
                    Settle Remaining Seats
                  </button>
                )}
                <Link
                  href="/"
                  className="flex min-h-[46px] w-full items-center justify-center rounded-full border border-[#DDD3C5] bg-white text-sm font-semibold text-[#1C1512]"
                >
                  Return to Home
                </Link>
              </div>
            </section>
          </main>
          <BottomNav />
        </div>
      </SessionGate>
    );
  }

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-64">
        <SubPageHeader title="Payment Detail" backHref="/orders" />

        <main className="flex-1 space-y-4 px-4 pt-2">
          {/* Session Bar */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4EE] px-3 py-1 text-xs font-semibold text-[#256D47]">
              <span className="h-2 w-2 rounded-full bg-[#256D47]" />
              {session.status === 'BILL_REQUESTED'
                ? 'Bill Requested'
                : 'Dining Active'}
            </span>
            <span className="text-xs font-semibold text-[#8D8179]">
              Session {session.sessionCode}
            </span>
          </div>

          {/* Checkout Heading */}
          <div>
            <h2 className="font-serif-editorial text-[26px] leading-tight font-semibold text-[#1C1512]">
              Table {session.tableNumber} Checkout
            </h2>
            <p className="mt-1 text-xs text-[#6F635B]">
              {bill.totalItemCount} craft selections served across{' '}
              {bill.seatBreakdowns.length || 1} seat{' '}
              {bill.seatBreakdowns.length === 1 ? 'tag' : 'tags'}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#256D47]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {bill.serverVerified
                  ? `Verified by Server ${bill.serverName}`
                  : 'Awaiting Server Verification'}
              </span>
              <span className="rounded-lg bg-[#F6EFE6] px-2.5 py-1 font-mono text-[11px] font-bold text-[#1C1512]">
                Pairing: {bill.pairingCode}
              </span>
            </div>
          </div>

          {bill.outstandingMinor === 0 ? (
            <section className="rounded-[24px] border border-[#EAE2D7] bg-white px-5 py-10 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F6EFE6] text-[#1C1512]">
                <CreditCard className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-serif-editorial text-xl font-semibold text-[#1C1512]">
                {bill.isFullyPaid ? 'Table Bill Settled' : 'No Active Balance Due'}
              </h3>
              <p className="mt-1.5 text-xs text-[#6F635B]">
                {bill.isFullyPaid
                  ? 'All submitted table orders have been paid.'
                  : 'Place an order from the Buna House menu to generate your table bill.'}
              </p>
              <Link
                href="/menu"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white"
              >
                Browse Menu
              </Link>
            </section>
          ) : (
            <>
              {/* Billing Mode Switcher */}
              <div
                role="tablist"
                aria-label="Billing mode"
                className="grid grid-cols-2 gap-2 rounded-2xl border border-[#EAE2D7] bg-white p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingMode === 'ALL_TABLE'}
                  onClick={() => setBillingMode('ALL_TABLE')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                    billingMode === 'ALL_TABLE'
                      ? 'bg-[#1C1512] text-white shadow-xs'
                      : 'text-[#6F635B]'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  All Table Total
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingMode === 'BY_SEAT'}
                  onClick={() => setBillingMode('BY_SEAT')}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
                    billingMode === 'BY_SEAT'
                      ? 'bg-[#1C1512] text-white shadow-xs'
                      : 'text-[#6F635B]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Pay by Color Seat
                </button>
              </div>

              {/* Seat Selector when Pay by Color Seat is active */}
              {billingMode === 'BY_SEAT' && (
                <section
                  aria-label="Select seats to pay"
                  className="rounded-[20px] border border-[#EAE2D7] bg-white p-3.5"
                >
                  <p className="text-xs font-bold text-[#1C1512]">
                    Select seat colors to settle
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    {bill.seatBreakdowns.map((sb) => {
                      const meta = SEAT_COLOR_META[sb.seat];
                      const selected = selectedBillSeats.includes(sb.seat);
                      return (
                        <button
                          key={sb.seat}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleBillSeat(sb.seat)}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                            selected
                              ? 'border-2 border-[#1C1512] bg-[#FAF7F2]'
                              : 'border-[#EAE2D7] bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: meta.dotColor }}
                            />
                            <span className="text-xs font-bold text-[#1C1512]">
                              {meta.label}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-[#1C1512] tabular-nums">
                            {formatEtb(sb.amountMinor)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Itemized Overview */}
              <section className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between border-b border-[#F3ECE2] pb-2.5">
                  <h3 className="text-[11px] font-bold tracking-[0.12em] text-[#8D8179] uppercase">
                    ITEMIZED OVERVIEW
                  </h3>
                  <span className="text-xs font-medium text-[#6F635B]">
                    {bill.totalItemCount}{' '}
                    {bill.totalItemCount === 1 ? 'item' : 'items'} ordered
                  </span>
                </div>

                <div className="mt-3 space-y-3">
                  {bill.items.map((item) => (
                    <div
                      key={item.orderItemId}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold text-[#1C1512]">
                          {item.quantity}× {item.productName}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          {item.seatColors.map((seat) => (
                            <SeatTagPill key={seat} seat={seat} />
                          ))}
                          {item.isSharedAcrossSeats && billingMode === 'BY_SEAT' && (
                            <span className="text-[10px] font-medium text-[#8D8179]">
                              (Split across {item.seatColors.length} seats)
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-[#1C1512] tabular-nums">
                        {formatEtb(item.payableMinor)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EAE2D7] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#256D47]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Includes 15% VAT &amp; 10% Service
                  </span>
                  <span
                    data-testid="bill-subtotal"
                    className="text-lg font-bold text-[#1C1512] tabular-nums"
                  >
                    {formatEtb(bill.subtotalMinor)}
                  </span>
                </div>
              </section>

              {/* Inline Online Payment Unavailable Warning (Additional Requirement #6) */}
              {isOnlineGatewayUnavailable && (
                <section
                  role="alert"
                  data-testid="online-payment-unavailable-warning"
                  className="rounded-[22px] border border-[#F3C8C8] bg-[#FDF0F0] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F9DADA] text-[#B83A3A]">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-[#8F2828]">
                        Online payment isn&apos;t available right now.
                      </h3>
                      <p className="text-xs leading-relaxed text-[#7D3636]">
                        Try again shortly or pay directly at the counter with staff.
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8F2828] shadow-2xs">
                        Cash, Telebirr &amp; POS accepted at counter
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* Add Barista & Server Tip */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1C1512]">
                    <Sparkles className="h-4 w-4 text-[#C86D51]" />
                    Add Barista &amp; Server Tip
                  </h3>
                  <span className="text-xs text-[#8D8179]">Appreciated</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {TIP_OPTIONS.map((pct) => {
                    const active = tipPercent === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTipPercent(pct)}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold transition-all ${
                          active
                            ? 'border-2 border-[#1C1512] bg-white text-[#1C1512] shadow-xs'
                            : 'border-[#EAE2D7] bg-white/80 text-[#6F635B]'
                        }`}
                      >
                        {pct === 0 ? 'None' : `${pct}%`}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Choose Payment Method */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1C1512]">
                    Choose Payment Method
                  </h3>
                  <span className="text-xs font-medium text-[#256D47]">
                    {selectedPaymentChannel === 'COUNTER'
                      ? 'Counter Settlement'
                      : 'Instant Table Clear'}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    const active = selectedPaymentMethod === method.id;
                    const disabledOnline =
                      isOnlineGatewayUnavailable && method.defaultChannel === 'ONLINE';
                    return (
                      <button
                        key={method.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setPaymentMethod(method.id, method.defaultChannel)
                        }
                        className={`relative flex min-h-[82px] flex-col items-center justify-center rounded-2xl border p-2 text-center transition-all ${
                          active
                            ? 'border-2 border-[#1C1512] bg-white shadow-xs'
                            : 'border-[#EAE2D7] bg-white/85'
                        } ${disabledOnline ? 'opacity-65' : ''}`}
                      >
                        {active && (
                          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1C1512]" />
                        )}
                        <Icon className="h-5 w-5 text-[#1C1512]" aria-hidden="true" />
                        <span className="mt-1.5 text-[11px] font-bold text-[#1C1512]">
                          {method.label}
                        </span>
                        <span className="text-[10px] text-[#6F635B]">
                          {disabledOnline ? 'Unavailable' : method.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAE2D7] bg-white p-3 text-xs text-[#6F635B]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D2E]" />
                  <span>
                    {selectedPaymentChannel === 'COUNTER'
                      ? `Counter settlement recorded as a demonstration for Table ${session.tableNumber}. Cash, Telebirr & POS are accepted at the counter.`
                      : `Simulated digital receipt will be paired directly with Table ${session.tableNumber} session (no real financial charge).`}
                  </span>
                </div>

                {/* Mock Payment Outcome Toggle (only for Online methods when gateway is up) */}
                {!isOnlineGatewayUnavailable && selectedPaymentChannel === 'ONLINE' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[#DDD3C5] bg-[#F6EFE6]/60 px-3 py-2 text-[11px]">
                    <span className="font-semibold text-[#6F635B]">
                      Mock Gateway Outcome:
                    </span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          ['SUCCESS', 'Success'],
                          ['GATEWAY_TIMEOUT', 'Timeout'],
                          ['DECLINED', 'Declined'],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setMockOutcome(val)}
                          className={`rounded-full px-2.5 py-0.5 font-semibold ${
                            mockOutcome === val
                              ? 'bg-[#1C1512] text-white'
                              : 'bg-white text-[#6F635B]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </main>

        {/* Sticky Payment Summary & Confirm CTA — preserves clean 16px gap above BottomNav */}
        {bill.outstandingMinor > 0 && (
          <div className="fixed bottom-[92px] left-1/2 z-30 w-[calc(100%-2rem)] max-w-[428px] -translate-x-1/2 rounded-[22px] border border-[#EAE2D7] bg-[#FAF7F2]/95 px-4 pt-3 pb-3 shadow-lg backdrop-blur-md">
            <div className="mb-2.5 flex items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold tracking-[0.12em] text-[#8D8179] uppercase">
                  TOTAL TO SETTLE
                </p>
                <p
                  data-testid="bill-total-to-settle"
                  className="text-2xl leading-none font-bold text-[#1C1512] tabular-nums"
                >
                  {formatEtb(bill.totalToSettleMinor)}
                </p>
              </div>
              <div className="text-right text-xs text-[#6F635B]">
                <p>
                  {billingMode === 'ALL_TABLE' ? 'Full table' : 'Selected seats'} (
                  {bill.totalItemCount} {bill.totalItemCount === 1 ? 'item' : 'items'})
                </p>
                <p className="font-semibold text-[#256D47] tabular-nums">
                  +{bill.tipPercent}% Tip ({formatEtb(bill.tipMinor)})
                </p>
              </div>
            </div>

            {isOnlineActionBlocked ? (
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH', 'COUNTER')}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#2A1A14] px-5 text-sm font-semibold text-white shadow-lg"
              >
                Online Unavailable — Switch to Counter Settlement
              </button>
            ) : (
              <button
                type="button"
                disabled={isProcessingPayment || bill.subtotalMinor <= 0}
                onClick={() => void handleConfirmPay()}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1C1512] px-5 text-[15px] font-semibold text-white shadow-lg transition-transform active:scale-[0.99] disabled:opacity-50"
              >
                {isProcessingPayment
                  ? 'Processing Payment...'
                  : selectedPaymentChannel === 'COUNTER'
                    ? `Confirm Counter Settlement (${activeMethodMeta.label})`
                    : `Confirm & Pay with ${activeMethodMeta.label}`}
              </button>
            )}
          </div>
        )}

        <BottomNav />
      </div>
    </SessionGate>
  );
}
