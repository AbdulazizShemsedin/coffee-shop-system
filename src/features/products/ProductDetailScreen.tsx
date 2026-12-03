'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Check,
  ChevronLeft,
  Flame,
  Heart,
  Minus,
  Palette,
  Plus,
  ShoppingBag,
  Snowflake,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SessionGate } from '@/components/sessions/SessionGate';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { calculateLineTotalMinor, calculateUnitPriceMinor } from '@/features/billing/calculator';
import { formatEtb, formatShortEtb } from '@/lib/formatting/currency';
import { selectCartTotals, useCafeStore } from '@/store/cafe-store';
import { SEAT_COLOR_META } from '@/styles/tokens';
import { Product, SeatColor, SelectedOptionItem } from '@/types/domain';

const ALL_SEATS: SeatColor[] = ['terracotta', 'sage', 'rose', 'slate'];

interface ProductDetailScreenProps {
  slug: string;
}

export function ProductDetailScreen({ slug }: ProductDetailScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editCartItemId = searchParams.get('edit') ?? undefined;

  const session = useCafeStore((s) => s.session);
  const products = useCafeStore((s) => s.products);
  const cart = useCafeStore((s) => s.cart);
  const favorites = useCafeStore((s) => s.favorites);
  const toggleFavorite = useCafeStore((s) => s.toggleFavorite);
  const addToCart = useCafeStore((s) => s.addToCart);

  const product: Product | undefined = useMemo(
    () => products.find((p) => p.slug === slug),
    [products, slug],
  );

  const editingItem = useMemo(
    () => (editCartItemId ? cart.find((c) => c.id === editCartItemId) : undefined),
    [cart, editCartItemId],
  );

  const [quantity, setQuantity] = useState(1);
  const [seatColors, setSeatColors] = useState<SeatColor[]>(['terracotta']);
  const [selectedByGroup, setSelectedByGroup] = useState<
    Record<string, SelectedOptionItem | undefined>
  >({});

  // Initialize defaults or pre-populate from cart item being edited
  useEffect(() => {
    if (!product) return;

    if (editingItem) {
      setQuantity(editingItem.quantity);
      setSeatColors(editingItem.seatColors);
      const map: Record<string, SelectedOptionItem> = {};
      for (const opt of editingItem.selectedOptions) {
        map[opt.groupId] = opt;
      }
      setSelectedByGroup(map);
      return;
    }

    const defaults: Record<string, SelectedOptionItem> = {};
    for (const group of product.customizationGroups) {
      const def =
        group.options.find((o) => o.isDefault && !o.isSoldOut) ??
        (group.required ? group.options.find((o) => !o.isSoldOut) : undefined);
      if (def) {
        defaults[group.id] = {
          groupId: group.id,
          groupName: group.name,
          optionId: def.id,
          optionLabel: def.label,
          priceDeltaMinor: def.priceDeltaMinor,
        };
      }
    }
    setSelectedByGroup(defaults);
    setQuantity(1);
    setSeatColors(['terracotta']);
  }, [product, editingItem]);

  if (!product) {
    return (
      <SessionGate>
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center">
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#1C1512]">
            Item Not Found
          </h1>
          <p className="mt-2 text-sm text-[#6F635B]">
            We couldn&apos;t find this drink on today&apos;s Buna House menu.
          </p>
          <button
            type="button"
            onClick={() => router.push('/menu')}
            className="mt-5 min-h-[44px] rounded-full bg-[#1C1512] px-6 text-sm font-semibold text-white"
          >
            Back to Menu
          </button>
        </div>
      </SessionGate>
    );
  }

  const isFavorite = favorites.includes(product.id);
  const isOrderingPaused = session.status === 'BILL_REQUESTED';

  const selectedOptions = Object.values(selectedByGroup).filter(
    (v): v is SelectedOptionItem => Boolean(v),
  );
  const unitPriceMinor = calculateUnitPriceMinor(
    product.basePriceMinor,
    selectedOptions,
  );
  const totalLineMinor = calculateLineTotalMinor(unitPriceMinor, quantity);

  const missingRequiredGroup = product.customizationGroups.find(
    (g) => g.required && !selectedByGroup[g.id],
  );

  const toggleSeatColor = (seat: SeatColor) => {
    setSeatColors((prev) => {
      if (prev.includes(seat)) {
        if (prev.length === 1) return prev; // Keep at least 1 seat assigned
        return prev.filter((s) => s !== seat);
      }
      return [...prev, seat];
    });
  };

  const handleSelectOption = (
    groupId: string,
    groupName: string,
    required: boolean,
    opt: { id: string; label: string; priceDeltaMinor: number; isSoldOut?: boolean },
  ) => {
    if (opt.isSoldOut) return;
    setSelectedByGroup((prev) => {
      const current = prev[groupId];
      if (!required && current?.optionId === opt.id) {
        return { ...prev, [groupId]: undefined };
      }
      return {
        ...prev,
        [groupId]: {
          groupId,
          groupName,
          optionId: opt.id,
          optionLabel: opt.label,
          priceDeltaMinor: opt.priceDeltaMinor,
        },
      };
    });
  };

  const cartTotals = selectCartTotals(cart);

  const handleSubmit = () => {
    const res = addToCart({
      product,
      selectedOptions,
      seatColors,
      quantity,
      editingCartItemId: editCartItemId,
    });
    if (res.ok) {
      router.push(editingItem ? '/cart' : '/menu');
    }
  };

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-28">
        {/* Hero Espresso Gradient Backdrop */}
        <div className="relative bg-gradient-to-b from-[#3D2112] via-[#5F3821] to-[#855436] pt-3 pb-10">
          <div className="flex items-center justify-between px-4 safe-pt">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#E66757]" />
                Table {session.tableNumber}
              </span>
              <Link
                href="/cart"
                aria-label={`View cart (${cartTotals.itemCount} items)`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md"
              >
                <ShoppingBag className="h-4 w-4" />
                {cartTotals.itemCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#2E7D4F]" />
                )}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto mt-3 h-52 w-52">
            <Image
              src={product.imagePath}
              alt={product.name}
              fill
              sizes="208px"
              className={`object-contain drop-shadow-2xl ${
                product.isSoldOut ? 'opacity-45 grayscale' : ''
              }`}
              priority
            />
          </div>
        </div>

        {/* Rounded Sheet Body */}
        <main className="-mt-6 flex-1 space-y-5 rounded-t-[28px] bg-white px-4 pt-3">
          <div
            aria-hidden="true"
            className="mx-auto h-1 w-10 rounded-full bg-[#DED7CE]"
          />
          {isOrderingPaused && <PausedOrderingBanner />}

          {/* Title & Favorite */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-serif-editorial text-[26px] leading-tight font-semibold text-[#1C1512]">
                {product.name}
              </h1>
              {product.isSoldOut && (
                <span className="mt-1 inline-block rounded-full bg-[#FDF0F0] px-2.5 py-0.5 text-[11px] font-bold text-[#B83A3A]">
                  Sold Out Today
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              aria-pressed={isFavorite}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                isFavorite
                  ? 'border-[#F3C8C8] bg-[#FDF0F4] text-[#D44D6E]'
                  : 'border-[#EAE2D7] bg-white text-[#6F635B]'
              }`}
            >
              <Heart className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Price & Quantity Stepper */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-medium text-[#8D8179]">Price</span>
              <span
                data-testid="product-unit-price"
                className="text-2xl font-bold text-[#1C1512] tabular-nums"
              >
                {formatEtb(unitPriceMinor, { decimals: true, includeSymbol: false })}
              </span>
              <span className="text-xs font-semibold text-[#6F635B]">ETB</span>
            </div>

            <div className="flex items-center gap-3 rounded-full border border-[#EAE2D7] bg-white px-2 py-1 shadow-2xs">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1512] hover:bg-[#F6EFE6]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                data-testid="product-quantity"
                className="min-w-[20px] text-center text-sm font-bold text-[#1C1512] tabular-nums"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1512] hover:bg-[#F6EFE6]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#6F635B]">{product.description}</p>

          {/* Table Color Tag */}
          <section className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#6F635B]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#1C1512]">Table Color Tag</h2>
              </div>
              <span className="rounded-full bg-[#EAF4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#256D47]">
                Shared Table Bill
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6F635B]">
              Assign order color (select 1 or more for your table seats)
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ALL_SEATS.map((seat) => {
                const meta = SEAT_COLOR_META[seat];
                const selected = seatColors.includes(seat);
                return (
                  <button
                    key={seat}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSeatColor(seat)}
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-[#1C1512] bg-white text-[#1C1512] shadow-xs'
                        : 'border-[#EAE2D7] bg-[#FAF7F2] text-[#6F635B]'
                    }`}
                  >
                    <span
                      className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: meta.dotColor }}
                    >
                      {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Data-Driven Customization Groups */}
          {product.customizationGroups.map((group) => {
            const currentSelection = selectedByGroup[group.id];

            if (group.type === 'size') {
              return (
                <section key={group.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#1C1512]">
                        {group.name}
                      </h2>
                      <p className="text-xs text-[#6F635B]">{group.subtitle}</p>
                    </div>
                    {group.required ? (
                      <span className="rounded-md bg-[#1C1512] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                        REQUIRED
                      </span>
                    ) : (
                      <span className="rounded-md bg-[#EFE7DC] px-2 py-0.5 text-[10px] font-semibold text-[#6F635B]">
                        Optional
                      </span>
                    )}
                  </div>

                  <div
                    className={`grid gap-2.5 ${
                      group.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                    }`}
                  >
                    {group.options.map((opt) => {
                      const active = currentSelection?.optionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={opt.isSoldOut}
                          aria-pressed={active}
                          onClick={() =>
                            handleSelectOption(group.id, group.name, group.required, opt)
                          }
                          className={`relative flex min-h-[92px] flex-col items-center justify-center rounded-[18px] border p-3 text-center transition-all ${
                            active
                              ? 'border-2 border-[#1C1512] bg-white shadow-sm'
                              : 'border-[#EAE2D7] bg-white/80 hover:border-[#C5B9AA]'
                          } ${opt.isSoldOut ? 'cursor-not-allowed opacity-50' : ''}`}
                        >
                          {opt.badge && (
                            <span className="absolute -top-2.5 rounded-full bg-[#256D47] px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
                              {opt.badge}
                            </span>
                          )}
                          <span className="text-sm font-bold text-[#1C1512]">
                            {opt.label}
                          </span>
                          {opt.sublabel && (
                            <span className="mt-0.5 text-[11px] text-[#6F635B]">
                              {opt.sublabel}
                            </span>
                          )}
                          <span className="mt-1 text-xs font-semibold text-[#1C1512] tabular-nums">
                            +{formatShortEtb(opt.priceDeltaMinor)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            }

            if (group.type === 'temperature') {
              return (
                <section key={group.id} className="space-y-2.5">
                  <div>
                    <h2 className="text-base font-bold text-[#1C1512]">{group.name}</h2>
                    <p className="text-xs text-[#6F635B]">{group.subtitle}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {group.options.map((opt) => {
                      const active = currentSelection?.optionId === opt.id;
                      const isWarm =
                        opt.id.includes('warm') || opt.id.includes('hot');
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            handleSelectOption(group.id, group.name, group.required, opt)
                          }
                          className={`flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border px-2 text-xs font-semibold transition-all ${
                            active
                              ? 'border-2 border-[#1C1512] bg-white text-[#1C1512] shadow-xs'
                              : 'border-[#EAE2D7] bg-white/75 text-[#6F635B]'
                          }`}
                        >
                          {isWarm ? (
                            <Flame className="h-3.5 w-3.5 text-[#C86D51]" />
                          ) : (
                            <Snowflake className="h-3.5 w-3.5 text-[#2B7BBB]" />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            }

            // Milk Choice & Extras vertical option cards
            return (
              <section key={group.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#1C1512]">{group.name}</h2>
                    <p className="text-xs text-[#6F635B]">{group.subtitle}</p>
                  </div>
                  <span className="rounded-md bg-[#EFE7DC] px-2.5 py-0.5 text-[11px] font-semibold text-[#6F635B]">
                    {group.required ? 'Required' : 'Optional'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.options.map((opt) => {
                    const active = currentSelection?.optionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={opt.isSoldOut}
                        aria-pressed={active}
                        aria-disabled={opt.isSoldOut}
                        onClick={() =>
                          handleSelectOption(group.id, group.name, group.required, opt)
                        }
                        className={`flex w-full items-center justify-between gap-3 rounded-[18px] border p-3.5 text-left transition-all ${
                          opt.isSoldOut
                            ? 'cursor-not-allowed border-[#EAE2D7] bg-[#F5F1EB] opacity-60'
                            : active
                              ? 'border-2 border-[#1C1512] bg-white shadow-xs'
                              : 'border-[#EAE2D7] bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? 'border-[#1C1512] bg-[#1C1512]'
                                : 'border-[#C5B9AA] bg-white'
                            }`}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-white" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-bold text-[#1C1512] ${
                                  opt.isSoldOut ? 'line-through opacity-75' : ''
                                }`}
                              >
                                {opt.label}
                              </span>
                              {opt.isSoldOut && (
                                <span className="rounded-md bg-[#E6DED3] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-[#6F635B] uppercase">
                                  SOLD OUT
                                </span>
                              )}
                            </div>
                            {opt.sublabel && (
                              <p className="mt-0.5 text-xs text-[#6F635B]">
                                {opt.sublabel}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="shrink-0 text-xs font-bold text-[#1C1512] tabular-nums">
                          +{formatEtb(opt.priceDeltaMinor)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </main>

        {/* Sticky Add to Cart CTA */}
        <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 border-t border-[#EAE2D7] bg-[#FAF7F2]/95 px-4 pt-3 pb-4 backdrop-blur-md safe-pb">
          <button
            type="button"
            disabled={isOrderingPaused || product.isSoldOut || Boolean(missingRequiredGroup)}
            onClick={handleSubmit}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#422316] px-6 text-[15px] font-semibold text-white shadow-lg transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#C5B9AA]"
          >
            {product.isSoldOut ? (
              <span>Sold Out</span>
            ) : isOrderingPaused ? (
              <span>Ordering Paused — Bill Requested</span>
            ) : missingRequiredGroup ? (
              <span>Select {missingRequiredGroup.name}</span>
            ) : (
              <span>
                {editingItem ? 'Update Item' : 'Add to Cart'} •{' '}
                {formatEtb(totalLineMinor)}
              </span>
            )}
          </button>
        </footer>
      </div>
    </SessionGate>
  );
}
