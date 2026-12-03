'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Coffee,
  Flame,
  Plus,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SubPageHeader } from '@/components/navigation/SubPageHeader';
import { SessionGate } from '@/components/sessions/SessionGate';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { SeatTagPill } from '@/components/ui/SeatTagPill';
import { formatEtb, formatShortEtb } from '@/lib/formatting/currency';
import { useCafeStore } from '@/store/cafe-store';
import { OrderStatus } from '@/types/domain';

const TRACKING_STAGES: Array<{
  status: OrderStatus;
  label: string;
  stepNum: number;
  icon: typeof Clock;
}> = [
  { status: 'WAITING', label: '1. WAITING', stepNum: 1, icon: Clock },
  { status: 'PLACED', label: '2. PLACED', stepNum: 2, icon: Check },
  { status: 'PREPARING', label: '3. PREPARING', stepNum: 3, icon: Flame },
  { status: 'SERVED', label: '4. SERVED', stepNum: 4, icon: Coffee },
];

const TOP_UP_IDS = [
  'prod-buna-traditional',
  'prod-regular-tea',
  'prod-bottled-water',
];

interface OrderTrackingScreenProps {
  orderId: string;
}

export function OrderTrackingScreen({ orderId }: OrderTrackingScreenProps) {
  const session = useCafeStore((s) => s.session);
  const orders = useCafeStore((s) => s.orders);
  const products = useCafeStore((s) => s.products);
  const staffRequests = useCafeStore((s) => s.staffRequests);
  const quickTopUpProduct = useCafeStore((s) => s.quickTopUpProduct);
  const cancelOrder = useCafeStore((s) => s.cancelOrder);
  const callStaff = useCafeStore((s) => s.callStaff);
  const simulateAdvanceOrder = useCafeStore((s) => s.simulateAdvanceOrder);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  const order = orders.find((o) => o.id === orderId) ?? orders[0];
  const isPaused = session.status === 'BILL_REQUESTED';

  const topUpProducts = useMemo(
    () =>
      TOP_UP_IDS.map((id) => products.find((p) => p.id === id)).filter(
        (p): p is NonNullable<typeof p> => Boolean(p),
      ),
    [products],
  );

  if (!order) {
    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2]">
          <SubPageHeader title="Order Progress" backHref="/orders" />
          <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <h2 className="font-serif-editorial text-2xl font-semibold text-[#1C1512]">
              Order not found
            </h2>
            <p className="mt-2 text-xs text-[#6F635B]">
              We couldn&apos;t locate this order in your active table session.
            </p>
            <Link
              href="/orders"
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white"
            >
              View My Orders
            </Link>
          </main>
        </div>
      </SessionGate>
    );
  }

  const currentStageIndex = TRACKING_STAGES.findIndex(
    (s) => s.status === order.status,
  );
  const progressPercent =
    order.status === 'CANCELLED'
      ? 0
      : currentStageIndex >= 0
        ? Math.round(((currentStageIndex + 1) / TRACKING_STAGES.length) * 100)
        : 25;
  const isCancellable = order.status === 'WAITING' || order.status === 'PLACED';
  const totalItemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const formattedTime = new Date(order.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const nextStage =
    currentStageIndex >= 0 && currentStageIndex < TRACKING_STAGES.length - 1
      ? TRACKING_STAGES[currentStageIndex + 1]
      : undefined;

  const recentAssistance = staffRequests.find((r) => r.type === 'ASSISTANCE');

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-8">
        <SubPageHeader title="Order Progress" backHref="/orders" />

        <main className="flex-1 space-y-4 px-4 pt-2">
          {isPaused && <PausedOrderingBanner />}

          {/* Order Progress Top Section matching reference */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#1C1512]">Order Progress</h2>
            <span
              data-testid="order-status-badge"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                order.status === 'CANCELLED'
                  ? 'bg-[#FDF0F0] text-[#B83A3A]'
                  : 'bg-[#C6ECCB] text-[#1E5629]'
              }`}
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              {order.status === 'CANCELLED'
                ? 'Cancelled'
                : order.status === 'SERVED'
                  ? 'Served'
                  : 'In Progress'}
            </span>
          </div>

          <section className="rounded-[24px] border border-[#EAE2D7] bg-white p-4 shadow-2xs">
            {order.status === 'CANCELLED' ? (
              <div className="rounded-2xl bg-[#FDF0F0] p-4 text-xs text-[#8F2828]">
                This order was cancelled before preparation and will not be billed.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const reached = idx <= currentStageIndex;
                    const active = idx === currentStageIndex;
                    const Icon = stage.icon;
                    return (
                      <div key={stage.status} className="flex flex-col items-center">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                            active
                              ? 'border-[#3E5F3E] bg-[#3E5F3E] text-white shadow-sm'
                              : reached
                                ? 'border-[#3E5F3E] bg-[#3E5F3E] text-white'
                                : 'border-[#EAE2D7] bg-[#F5F1EB] text-[#9B8E85]'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <span
                          className={`mt-2 text-[9px] font-bold tracking-wider ${
                            reached ? 'text-[#1C1512]' : 'text-[#9B8E85]'
                          }`}
                        >
                          {stage.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7DC]">
                  <div
                    className="h-full rounded-full bg-[#3E5F3E] transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {nextStage && (
                  <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs">
                    <span className="text-[#6F635B]">
                      Demo barista simulation
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void simulateAdvanceOrder(order.id, nextStage.status)
                      }
                      className="rounded-full bg-[#0F3D2E] px-3 py-1 text-[11px] font-semibold text-white"
                    >
                      Mark {nextStage.status}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Read Cafe Papers CTA */}
          <Link
            href="/read"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2B1C16] px-5 text-sm font-semibold text-white shadow-md"
          >
            <BookOpen className="h-4 w-4" />
            Read cafe papers while you wait
          </Link>

          {/* Order Details Card */}
          <section className="rounded-[24px] border border-[#EAE2D7] bg-white p-4 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#1C1512]">
                  Order #{order.orderNumber} Details
                </h2>
                <p className="text-xs text-[#6F635B]">
                  {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} ordered at{' '}
                  {formattedTime} • Code {order.pairingCode}
                </p>
              </div>
              <span className="text-base font-bold text-[#1C1512] tabular-nums">
                {formatEtb(order.totalMinor)}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl bg-[#FAF7F2] p-2.5"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      sizes="56px"
                      className="object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#1C1512]">
                      {item.quantity}× {item.productName}
                    </p>
                    <p className="text-[11px] text-[#6F635B]">{item.summaryText}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.seatColors.map((seat) => (
                        <SeatTagPill key={seat} seat={seat} />
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#1C1512] tabular-nums">
                    {formatEtb(item.lineTotalMinor)}
                  </span>
                </div>
              ))}
            </div>

            {order.note && (
              <p className="mt-3 rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs text-[#6F635B]">
                <span className="font-semibold text-[#1C1512]">Note: </span>
                {order.note}
              </p>
            )}

            {/* Additional Top-Up to Table */}
            <div className="mt-4 border-t border-[#F3ECE2] pt-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-[0.12em] text-[#8D8179] uppercase">
                  + ADDITIONAL TOP-UP TO TABLE
                </span>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#3B5943]"
                >
                  Full Menu <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {topUpProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isPaused || order.status === 'CANCELLED'}
                    onClick={() => void quickTopUpProduct(p)}
                    className="flex flex-col items-start rounded-xl border border-[#EAE2D7] bg-[#FAF7F2] px-2.5 py-2 text-left transition-colors hover:border-[#1C1512] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C1512]">
                      <Plus className="h-3 w-3" />
                      {p.name.split(' ')[0]}
                    </span>
                    <span className="text-[11px] font-medium text-[#6F635B] tabular-nums">
                      {formatShortEtb(p.basePriceMinor)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {recentAssistance && (
            <div className="rounded-2xl border border-[#BEE0CB] bg-[#EAF4EE] px-4 py-3 text-xs text-[#1D5436]">
              Staff notification logged at{' '}
              {new Date(recentAssistance.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              (Simulated). An attendant is heading to Table {session.tableNumber}.
            </div>
          )}

          {/* Call Staff & Cancel Order */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void callStaff()}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#DDD3C5] bg-[#EFE9DF] px-4 text-xs font-semibold text-[#1C1512]"
            >
              <Bell className="h-4 w-4" />
              Call Staff
            </button>

            <button
              type="button"
              disabled={!isCancellable}
              onClick={() => setCancelModalOpen(true)}
              title={
                isCancellable
                  ? 'Cancel this order'
                  : 'Cannot cancel once preparation has started'
              }
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#F3C8C8] bg-white px-4 text-xs font-semibold text-[#B83A3A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <XCircle className="h-4 w-4" />
              Cancel Order
            </button>
          </div>
          {!isCancellable && order.status !== 'CANCELLED' && (
            <p className="text-center text-[11px] text-[#8D8179]">
              Cancellation is closed once barista preparation has begun.
            </p>
          )}
        </main>

        <ConfirmDialog
          open={cancelModalOpen}
          title={`Cancel Order #${order.orderNumber}?`}
          description="Your order has not started brewing yet. Cancelling will remove it from your table bill."
          confirmLabel="Yes, Cancel Order"
          cancelLabel="Keep Order"
          destructive
          onCancel={() => setCancelModalOpen(false)}
          onConfirm={() => {
            setCancelModalOpen(false);
            void cancelOrder(order.id);
          }}
        />
      </div>
    </SessionGate>
  );
}
