'use client';

import { SlidersHorizontal, X, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useCafeStore } from '@/store/cafe-store';
import { OrderStatus } from '@/types/domain';

const ORDER_STAGES: OrderStatus[] = ['WAITING', 'PLACED', 'PREPARING', 'SERVED'];

export function SimulationDrawer() {
  const [open, setOpen] = useState(false);
  const session = useCafeStore((s) => s.session);
  const orders = useCafeStore((s) => s.orders);
  const paymentAvailability = useCafeStore((s) => s.paymentAvailability);
  const staffReopenTable = useCafeStore((s) => s.staffReopenTable);
  const staffCloseSession = useCafeStore((s) => s.staffCloseSession);
  const simulateSessionStatus = useCafeStore((s) => s.simulateSessionStatus);
  const simulateAdvanceOrder = useCafeStore((s) => s.simulateAdvanceOrder);
  const simulateSetPaymentAvailability = useCafeStore(
    (s) => s.simulateSetPaymentAvailability,
  );
  const resetDemo = useCafeStore((s) => s.resetDemo);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Staff & Demo Simulation Controls"
        title="Staff & Demo Simulation Controls"
        className="fixed top-2 left-1/2 z-50 flex h-6 -translate-x-1/2 items-center gap-1 rounded-full border border-[#DDD3C5]/80 bg-white/80 px-2.5 text-[10px] font-semibold text-[#1C1512] opacity-70 shadow-xs backdrop-blur-sm transition-opacity hover:opacity-100"
      >
        <SlidersHorizontal className="h-3 w-3 text-[#0F3D2E]" />
        <span>Staff Sim</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Staff & Demo Simulation Controls"
          className="fixed inset-0 z-[65] flex items-end justify-center bg-black/45 p-3 sm:items-center"
        >
          <div className="max-h-[85dvh] w-full max-w-[430px] overflow-y-auto rounded-[24px] bg-[#FAF7F2] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#1C1512]">
                  Staff & Mock Environment Controls
                </h2>
                <p className="text-xs text-[#6F635B]">
                  Simulate barista, staff, and gateway transitions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close simulation controls"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFE7DC] text-[#1C1512]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Session state controls */}
              <div className="rounded-2xl border border-[#EAE2D7] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1C1512]">
                    Table Session ({session.tableNumber})
                  </span>
                  <span className="rounded-full bg-[#F6EFE6] px-2.5 py-0.5 text-[10px] font-bold text-[#1C1512]">
                    {session.status}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void simulateSessionStatus('ACTIVE')}
                    className="rounded-xl border border-[#EAE2D7] px-3 py-2 text-xs font-semibold text-[#1C1512] hover:bg-[#F6EFE6]"
                  >
                    Active Session
                  </button>
                  <button
                    type="button"
                    onClick={() => void simulateSessionStatus('BILL_REQUESTED')}
                    className="rounded-xl border border-[#EAE2D7] px-3 py-2 text-xs font-semibold text-[#1C1512] hover:bg-[#F6EFE6]"
                  >
                    Pause (Bill Requested)
                  </button>
                  {session.status === 'BILL_REQUESTED' && (
                    <button
                      type="button"
                      onClick={() => void staffReopenTable()}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#0F3D2E] px-3 py-2 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Staff: Reopen Table Ordering
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void simulateSessionStatus('INVALID_QR')}
                    className="rounded-xl border border-[#F3C8C8] bg-[#FDF0F0] px-3 py-2 text-xs font-semibold text-[#8F2828]"
                  >
                    Expired / Invalid QR
                  </button>
                  <button
                    type="button"
                    onClick={() => void staffCloseSession()}
                    className="rounded-xl border border-[#EAE2D7] bg-[#F6EFE6] px-3 py-2 text-xs font-semibold text-[#1C1512]"
                  >
                    Staff: End Session
                  </button>
                </div>
              </div>

              {/* Payment Gateway Availability */}
              <div className="rounded-2xl border border-[#EAE2D7] bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1C1512]">
                    Online Payment Gateway
                  </span>
                  <span className="text-[11px] font-semibold text-[#6F635B]">
                    {paymentAvailability}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void simulateSetPaymentAvailability('AVAILABLE')}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                      paymentAvailability === 'AVAILABLE'
                        ? 'bg-[#0F3D2E] text-white'
                        : 'border border-[#EAE2D7] text-[#1C1512]'
                    }`}
                  >
                    Available
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void simulateSetPaymentAvailability('TEMPORARILY_UNAVAILABLE')
                    }
                    className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                      paymentAvailability === 'TEMPORARILY_UNAVAILABLE'
                        ? 'bg-[#B83A3A] text-white'
                        : 'border border-[#EAE2D7] text-[#1C1512]'
                    }`}
                  >
                    Unavailable
                  </button>
                </div>
              </div>

              {/* Order Status Controls */}
              {orders.length > 0 && (
                <div className="rounded-2xl border border-[#EAE2D7] bg-white p-3.5">
                  <p className="text-xs font-bold text-[#1C1512]">
                    Barista Order Queue
                  </p>
                  <div className="mt-2 space-y-2.5">
                    {orders.slice(0, 3).map((order) => (
                      <div
                        key={order.id}
                        className="rounded-xl bg-[#FAF7F2] p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>Order #{order.orderNumber}</span>
                          <span className="text-[#0F3D2E]">{order.status}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ORDER_STAGES.map((stage) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() =>
                                void simulateAdvanceOrder(order.id, stage)
                              }
                              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                order.status === stage
                                  ? 'bg-[#1C1512] text-white'
                                  : 'bg-white text-[#6F635B] border border-[#EAE2D7]'
                              }`}
                            >
                              {stage}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  void resetDemo();
                  setOpen(false);
                }}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#DDD3C5] bg-white text-xs font-semibold text-[#1C1512]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Entire Table Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
