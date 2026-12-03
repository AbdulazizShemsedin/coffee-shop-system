'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Lock, ReceiptText } from 'lucide-react';
import { SubPageHeader } from '@/components/navigation/SubPageHeader';
import { SessionGate } from '@/components/sessions/SessionGate';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { SeatTagPill } from '@/components/ui/SeatTagPill';
import { formatEtb } from '@/lib/formatting/currency';
import { useBillSummary } from '@/hooks/use-bill-summary';
import { useCafeStore } from '@/store/cafe-store';

export function MyOrdersScreen() {
  const router = useRouter();
  const session = useCafeStore((s) => s.session);
  const orders = useCafeStore((s) => s.orders);
  const requestBill = useCafeStore((s) => s.requestBill);
  const billSummary = useBillSummary();

  const billableOrders = orders.filter((o) => o.status !== 'CANCELLED');
  const isPaused = session.status === 'BILL_REQUESTED';

  const handleAskForBill = async () => {
    const res = await requestBill();
    if (res.ok) {
      router.push('/bill');
    }
  };

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
        <SubPageHeader title="My Orders" backHref="/menu" />

        <main className="flex-1 space-y-4 px-4 pt-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#8D8179] uppercase">
                TABLE {session.tableNumber} • {session.sessionCode}
              </p>
              <h2 className="font-serif-editorial text-2xl font-semibold text-[#1C1512]">
                Your table orders
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE2D7] bg-white px-3 py-1 text-xs font-semibold text-[#1C1512]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isPaused ? 'bg-[#C86D51]' : 'bg-[#256D47]'
                }`}
              />
              {isPaused ? 'Bill Requested' : 'Live Session'}
            </span>
          </div>

          {isPaused && <PausedOrderingBanner />}

          {orders.length === 0 ? (
            <div className="rounded-[24px] border border-[#EAE2D7] bg-white px-5 py-12 text-center shadow-2xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F6EFE6] text-[#1C1512]">
                <ReceiptText className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-serif-editorial text-xl font-semibold text-[#1C1512]">
                No submitted orders yet
              </h3>
              <p className="mt-1.5 text-xs text-[#6F635B]">
                Once you send an order from your cart, you can track barista progress
                and ask for the bill here.
              </p>
              <Link
                href="/menu"
                className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white"
              >
                Explore Menu
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-3.5">
                {orders.map((order) => (
                  <section
                    key={order.id}
                    className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#F3ECE2] pb-2.5">
                      <div>
                        <span className="text-sm font-bold text-[#1C1512]">
                          Order #{order.orderNumber}
                        </span>
                        <span className="ml-2 text-xs text-[#6F635B]">
                          Pass {order.pairingCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            order.status === 'CANCELLED'
                              ? 'bg-[#FDF0F0] text-[#B83A3A]'
                              : order.status === 'SERVED'
                                ? 'bg-[#EAF4EE] text-[#256D47]'
                                : 'bg-[#F6EFE6] text-[#1C1512]'
                          }`}
                        >
                          {order.status}
                        </span>
                        <Link
                          href={`/orders/${order.id}`}
                          className="inline-flex items-center text-xs font-semibold text-[#0F3D2E]"
                        >
                          Track <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="mt-3 space-y-3">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-start gap-3">
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FAF7F2]">
                            <Image
                              src={item.productImage}
                              alt={item.productName}
                              fill
                              sizes="56px"
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="mb-1 flex flex-wrap gap-1">
                              {item.seatColors.map((seat) => (
                                <SeatTagPill key={seat} seat={seat} showSuffix />
                              ))}
                            </div>
                            <p className="font-serif-editorial text-base font-semibold text-[#1C1512]">
                              {item.quantity}× {item.productName}
                            </p>
                            <p className="text-xs text-[#6F635B]">{item.summaryText}</p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-[#1C1512] tabular-nums">
                            {formatEtb(item.lineTotalMinor)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {/* Financial Summary */}
              <section className="space-y-2 rounded-[22px] border border-[#EAE2D7] bg-white p-4 text-sm shadow-2xs">
                <div className="flex items-center justify-between text-[#6F635B]">
                  <span>Items subtotal</span>
                  <span className="font-semibold text-[#1C1512] tabular-nums">
                    {formatEtb(billSummary.outstandingMinor + billSummary.paidMinor)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#6F635B]">
                  <span>Service charge &amp; VAT</span>
                  <span className="font-semibold text-[#256D47]">Included</span>
                </div>
                {billSummary.paidMinor > 0 && (
                  <div className="flex items-center justify-between text-[#256D47]">
                    <span>Already settled</span>
                    <span className="font-semibold tabular-nums">
                      -{formatEtb(billSummary.paidMinor)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#EAE2D7] pt-2.5 text-base font-bold text-[#1C1512]">
                  <span>Total due</span>
                  <span className="tabular-nums">
                    {formatEtb(billSummary.outstandingMinor)}
                  </span>
                </div>
              </section>
            </>
          )}
        </main>

        {billableOrders.length > 0 && (
          <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 border-t border-[#EAE2D7] bg-[#FAF7F2] px-4 pt-3 pb-3 safe-pb">
            <button
              type="button"
              onClick={() => void handleAskForBill()}
              className="flex min-h-[50px] w-full items-center justify-between rounded-xl bg-[#422316] px-5 text-white shadow-lg transition-transform active:scale-[0.99]"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <ReceiptText className="h-4 w-4" />
                {isPaused ? 'View Table Bill' : 'Ask for the bill'}
              </span>
              <span className="text-sm font-bold tabular-nums">
                {formatEtb(billSummary.outstandingMinor)}
              </span>
            </button>
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] text-[#8D8179]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Pay at the counter or request for bill when ready
            </p>
          </footer>
        )}
      </div>
    </SessionGate>
  );
}
