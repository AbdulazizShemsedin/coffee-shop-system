'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  Lock,
  Minus,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useMemo } from 'react';
import { SubPageHeader } from '@/components/navigation/SubPageHeader';
import { SessionGate } from '@/components/sessions/SessionGate';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { SeatTagPill } from '@/components/ui/SeatTagPill';
import { PRICING_CONFIG } from '@/config/pricing';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { formatEtb, formatShortEtb } from '@/lib/formatting/currency';
import { selectCartTotals, useCafeStore } from '@/store/cafe-store';

const CART_TOP_UP_IDS = [
  'prod-buna-traditional',
  'prod-regular-tea',
  'prod-bottled-water',
];

export function CartScreen() {
  const router = useRouter();
  const isOnline = useOnlineStatus();

  const session = useCafeStore((s) => s.session);
  const cart = useCafeStore((s) => s.cart);
  const products = useCafeStore((s) => s.products);
  const baristaNote = useCafeStore((s) => s.baristaNote);
  const isSubmittingOrder = useCafeStore((s) => s.isSubmittingOrder);

  const addToCart = useCafeStore((s) => s.addToCart);
  const updateCartQuantity = useCafeStore((s) => s.updateCartQuantity);
  const removeCartItem = useCafeStore((s) => s.removeCartItem);
  const toggleAddonInCart = useCafeStore((s) => s.toggleAddonInCart);
  const setBaristaNote = useCafeStore((s) => s.setBaristaNote);
  const submitOrder = useCafeStore((s) => s.submitOrder);

  const totals = selectCartTotals(cart);
  const isPaused = session.status === 'BILL_REQUESTED';

  const fendishaAddon = useMemo(
    () => products.find((p) => p.id === 'prod-fendisha-popcorn'),
    [products],
  );
  const addonAdded = Boolean(
    fendishaAddon && cart.some((item) => item.productId === fendishaAddon.id),
  );
  const quickTopUps = useMemo(
    () =>
      CART_TOP_UP_IDS.map((id) => products.find((p) => p.id === id)).filter(
        (p): p is NonNullable<typeof p> => Boolean(p),
      ),
    [products],
  );

  const handleSendOrder = async () => {
    const res = await submitOrder();
    if (res.ok && res.order) {
      router.push(`/orders/${res.order.id}/confirmation`);
    }
  };

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-32">
        <SubPageHeader title="Cart" backHref="/menu" />

        <main className="flex-1 space-y-4 px-4 pt-2">
          {/* Subheader */}
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#8D8179] uppercase">
                REVIEWING TICKET
              </p>
              <h2 className="text-xl font-bold tracking-tight text-[#1C1512]">
                Your table order
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAE2D7] bg-white px-3 py-1 text-xs font-semibold text-[#1C1512]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isPaused ? 'bg-[#C86D51]' : 'bg-[#256D47]'
                }`}
              />
              {isPaused ? 'Paused' : 'Live Session'}
            </span>
          </div>

          {isPaused && <PausedOrderingBanner />}

          {cart.length === 0 ? (
            <div className="rounded-[24px] border border-[#EAE2D7] bg-white px-5 py-12 text-center shadow-2xs">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F6EFE6] text-[#1C1512]">
                <UtensilsCrossed className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-serif-editorial text-xl font-semibold text-[#1C1512]">
                Your table order is empty
              </h3>
              <p className="mt-1.5 text-xs text-[#6F635B]">
                Add fresh Sidama pours, iced teas, or warm pastries from the menu.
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
              {/* Cart Line Items */}
              <div className="space-y-3">
                {cart.map((item) => {
                  const optionSummary = item.selectedOptions
                    .map((o) => o.optionLabel)
                    .join(' • ');
                  return (
                    <article
                      key={item.id}
                      data-testid={`cart-item-${item.productSlug}`}
                      className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#FAF7F2]">
                          <Image
                            src={item.productImage}
                            alt={item.productName}
                            fill
                            sizes="64px"
                            className="object-contain p-1"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1">
                              {item.seatColors.map((seat) => (
                                <SeatTagPill key={seat} seat={seat} showSuffix />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.id)}
                              aria-label={`Remove ${item.productName}`}
                              className="rounded-full p-1 text-[#8D8179] hover:bg-[#FDF0F0] hover:text-[#B83A3A]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-base leading-tight font-bold text-[#1C1512]">
                                {item.productName}
                              </h3>
                              {optionSummary && (
                                <p className="mt-0.5 text-xs text-[#6F635B]">
                                  {optionSummary}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 rounded-full border border-[#EAE2D7] bg-[#FAF7F2] px-1.5 py-1">
                              <button
                                type="button"
                                aria-label={`Decrease quantity of ${item.productName}`}
                                onClick={() => updateCartQuantity(item.id, -1)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#1C1512]"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[16px] text-center text-xs font-bold text-[#1C1512] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase quantity of ${item.productName}`}
                                onClick={() => updateCartQuantity(item.id, 1)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#1C1512]"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-1.5 text-sm font-bold text-[#1C1512] tabular-nums">
                            {formatEtb(item.lineTotalMinor)}
                          </p>
                        </div>
                      </div>

                      {item.productId !== 'prod-fendisha-popcorn' && (
                        <div className="mt-3 border-t border-[#F3ECE2] pt-2.5">
                          <Link
                            href={`/menu/${item.productSlug}?edit=${item.id}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B5943] hover:text-[#1C1512]"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Edit options
                          </Link>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Additional Top-Up to Table matching Cart & Note screenshot */}
              <section className="space-y-2">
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
                <div className="grid grid-cols-3 gap-2">
                  {quickTopUps.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isPaused}
                      onClick={() =>
                        addToCart({
                          product: p,
                          selectedOptions: [],
                          seatColors: ['terracotta'],
                          quantity: 1,
                        })
                      }
                      className="flex flex-col items-start rounded-xl border border-[#EAE2D7] bg-white px-2.5 py-2 text-left transition-colors hover:border-[#1C1512] disabled:opacity-50"
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C1512]">
                        <Plus className="h-3 w-3" />
                        {p.name.split(' ')[0]}
                      </span>
                      <span className="text-[10px] font-medium text-[#6F635B] tabular-nums">
                        {formatShortEtb(p.basePriceMinor)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Suggested Add-on: Roasted Popcorn (Fendisha) */}
              {fendishaAddon && (
                <div className="flex items-center justify-between gap-3 rounded-[22px] border border-[#EAE2D7] bg-white p-3.5 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#FAF7F2]">
                      <Image
                        src={fendishaAddon.imagePath}
                        alt={fendishaAddon.name}
                        fill
                        sizes="56px"
                        className="object-contain p-1"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold tracking-[0.1em] text-[#3B5943] uppercase">
                        TRADITIONAL TOUCH
                      </span>
                      <p className="text-sm font-bold text-[#1C1512]">
                        {fendishaAddon.name}
                      </p>
                      <p className="text-xs text-[#6F635B]">
                        Complimentary with traditional Buna
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isPaused}
                    onClick={() => toggleAddonInCart(fendishaAddon)}
                    className={`min-h-[34px] shrink-0 rounded-full px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                      addonAdded
                        ? 'bg-[#EFE9DF] text-[#1C1512]'
                        : 'bg-[#1C1512] text-white'
                    }`}
                  >
                    {addonAdded ? 'Added' : '+ Add'}
                  </button>
                </div>
              )}

              {/* Note for Barista & Kitchen */}
              <section className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="barista-note"
                    className="text-sm font-bold text-[#1C1512]"
                  >
                    Note for the Barista &amp; Kitchen
                  </label>
                  <span className="text-[11px] font-medium text-[#8D8179] tabular-nums">
                    {baristaNote.length} / {PRICING_CONFIG.maxBaristaNoteLength}
                  </span>
                </div>
                <textarea
                  id="barista-note"
                  rows={3}
                  maxLength={PRICING_CONFIG.maxBaristaNoteLength}
                  value={baristaNote}
                  onChange={(e) => setBaristaNote(e.target.value)}
                  placeholder="e.g. Extra hot, bring buna together with popcorn, sugar on the side..."
                  className="mt-2.5 w-full resize-none rounded-2xl border border-[#EAE2D7] bg-[#FAF7F2] p-3 text-xs leading-relaxed text-[#1C1512] placeholder:text-[#9B8E85] outline-none focus:border-[#1C1512]"
                />
              </section>

              {/* Totals Summary */}
              <section className="space-y-2 rounded-[22px] border border-[#EAE2D7] bg-white p-4 text-sm shadow-2xs">
                <div className="flex items-center justify-between text-[#6F635B]">
                  <span>Items subtotal</span>
                  <span className="font-semibold text-[#1C1512] tabular-nums">
                    {formatEtb(totals.subtotalMinor)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#6F635B]">
                  <span>Service charge &amp; VAT</span>
                  <span className="font-semibold text-[#256D47]">Included</span>
                </div>
                <div className="flex items-center justify-between border-t border-[#EAE2D7] pt-2.5 text-base font-bold text-[#1C1512]">
                  <span>Total due</span>
                  <span
                    data-testid="cart-total-due"
                    className="text-[#3E5F3E] tabular-nums"
                  >
                    {formatEtb(totals.totalMinor)}
                  </span>
                </div>
              </section>
            </>
          )}
        </main>

        {cart.length > 0 && (
          <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 border-t border-[#EAE2D7] bg-[#FAF7F2]/95 px-4 pt-3 pb-3 backdrop-blur-md safe-pb">
            <button
              type="button"
              disabled={isPaused || isSubmittingOrder || !isOnline}
              onClick={() => void handleSendOrder()}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl bg-[#422316] px-5 text-white shadow-lg transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#B8ABA0]"
            >
              <span className="inline-flex items-center gap-2 text-[15px] font-semibold">
                <ReceiptText className="h-4 w-4" aria-hidden="true" />
                {isSubmittingOrder
                  ? 'Sending Order...'
                  : !isOnline
                    ? 'Offline — Reconnect to Send'
                    : isPaused
                      ? 'Ordering Paused'
                      : 'Send Order'}
              </span>
              <span className="text-[15px] font-bold tabular-nums">
                {formatEtb(totals.totalMinor)}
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
