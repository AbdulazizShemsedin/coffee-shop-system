'use client';

import Link from 'next/link';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SubPageHeader } from '@/components/navigation/SubPageHeader';
import { SessionGate } from '@/components/sessions/SessionGate';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useCafeStore } from '@/store/cafe-store';

interface OrderConfirmationScreenProps {
  orderId: string;
}

export function OrderConfirmationScreen({
  orderId,
}: OrderConfirmationScreenProps) {
  const session = useCafeStore((s) => s.session);
  const orders = useCafeStore((s) => s.orders);
  const articles = useCafeStore((s) => s.articles);
  const callStaff = useCafeStore((s) => s.callStaff);
  const cancelOrder = useCafeStore((s) => s.cancelOrder);

  const order = orders.find((o) => o.id === orderId) ?? orders[0];
  const featuredArticle = articles[0];

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => setIsPlaying(false);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('ended', onEnded);
      audio.pause();
    };
  }, []);

  const toggleAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  if (!order) {
    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2]">
          <SubPageHeader title="Order Confirmation" backHref="/orders" />
          <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <h2 className="font-serif-editorial text-2xl font-semibold text-[#1C1512]">
              No active confirmation found
            </h2>
            <p className="mt-2 text-xs text-[#6F635B]">
              Place an order from the Buna House menu to generate your Table Pass.
            </p>
            <Link
              href="/menu"
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white"
            >
              Browse Menu
            </Link>
          </main>
        </div>
      </SessionGate>
    );
  }

  const codeChars = order.pairingCode.padEnd(4, '0').slice(0, 4).split('');
  const isCancellable = order.status === 'WAITING' || order.status === 'PLACED';

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-8">
        <SubPageHeader title="Order Confirmation" backHref="/orders" />

        <main className="flex-1 space-y-4 px-4 pt-2">
          {/* Blush Table Pass Card matching reference */}
          <section className="rounded-[24px] border border-[#F0DDD3] bg-[#FBF0EA] p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#F7DED4] px-3 py-1 text-[11px] font-bold tracking-wider text-[#9E4939] uppercase">
                # TABLE PASS
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1C1512]">
                Table {order.tableNumber}
              </span>
            </div>

            <p className="mt-4 text-center text-xs font-medium text-[#6F635B]">
              Show code to attendant upon arrival
            </p>

            <div
              data-testid="table-pass-code"
              aria-label={`Table pairing code ${order.pairingCode}`}
              className="mt-3 grid grid-cols-4 gap-2.5"
            >
              {codeChars.map((ch, idx) => (
                <div
                  key={`${ch}-${idx}`}
                  className="flex h-14 items-center justify-center rounded-2xl bg-white text-xl font-bold text-[#1C1512] shadow-xs"
                >
                  {ch}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-3 text-xs font-medium text-[#1C1512]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EAF4EE] text-[#256D47]">
                {order.staffVerified ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
              </span>
              <span>
                {order.staffVerified
                  ? `Confirmed by ${session.serverName} — Order #${order.orderNumber} is with the barista.`
                  : 'A staff member will confirm your order in a moment.'}
              </span>
            </div>

            <div className="mt-3">
              <Link
                href={`/orders/${order.id}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C6ECCB] px-3 py-1 text-[11px] font-semibold text-[#1E5629]"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                View order status
              </Link>
            </div>
          </section>

          {/* Stories, Tender Followup & Notes Curated Card */}
          {featuredArticle && (
            <section className="rounded-[24px] border border-[#F0DDD3] bg-[#FBF0EA] p-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#6F635B]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5DDD2] text-[#9E4939]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>
                  Stories, Tender Followup &amp; Notes curated for your table
                </span>
              </div>

              <Link
                href={`/read?article=${featuredArticle.slug}`}
                className="mt-3 block rounded-[20px] border border-[#EAE2D7] bg-white p-4 shadow-2xs transition-colors hover:bg-[#FDFBF8]"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F7DED4] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#9E4939] uppercase">
                  ADDIS MUNICIPAL TENDER
                </span>
                <h2 className="mt-2.5 text-base leading-snug font-bold text-[#1C1512]">
                  {featuredArticle.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6F635B]">
                  {featuredArticle.summary}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#F3ECE2] pt-2.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#256D47]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {featuredArticle.isTender
                      ? 'Verified Public Tender'
                      : 'Curated Roastery Brief'}
                  </span>
                  <span className="text-[#8D8179]">
                    {featuredArticle.budgetLabel
                      ? `${featuredArticle.budgetLabel} • `
                      : ''}
                    {featuredArticle.readMinutes} min read
                  </span>
                </div>
              </Link>

              {featuredArticle.hasAudio && featuredArticle.audioPath && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-[18px] border border-[#EAE2D7] bg-white p-2.5">
                  <audio ref={audioRef} src={featuredArticle.audioPath} preload="metadata" />
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleAudio()}
                      aria-label={
                        isPlaying ? 'Pause audio deep-dive' : 'Play audio deep-dive'
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2B1C16] text-white"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-0.5" />
                      )}
                    </button>
                    <p className="truncate text-[11px] font-bold text-[#256D47]">
                      {featuredArticle.audioTitle}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#EAE2D7] px-2.5 py-1 text-[10px] font-semibold text-[#1C1512]">
                    <Volume2 className="h-3 w-3" />
                    {featuredArticle.audioDurationLabel}
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Bottom Actions matching screenshot */}
          <Link
            href="/read"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#2B1C16] px-5 text-sm font-semibold text-white shadow-md"
          >
            <BookOpen className="h-4 w-4" />
            Explore more while you wait
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void callStaff()}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#DDD3C5] bg-[#EFE9DF] px-4 text-xs font-semibold text-[#1C1512]"
            >
              <Bell className="h-4 w-4" />
              Call Staff
            </button>

            <button
              type="button"
              disabled={!isCancellable}
              onClick={() => setCancelModalOpen(true)}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#F3C8C8] bg-white px-4 text-xs font-semibold text-[#B83A3A] disabled:opacity-45"
            >
              <XCircle className="h-4 w-4" />
              Cancel Order
            </button>
          </div>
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
