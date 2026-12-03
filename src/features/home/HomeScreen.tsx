'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Croissant,
  Info,
  Leaf,
  ShoppingBag,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { useState } from 'react';
import { SessionGate } from '@/components/sessions/SessionGate';
import { QrScannerModal } from '@/components/sessions/QrScannerModal';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { PRODUCT_IMAGE_MAP } from '@/lib/assets/catalog-assets';
import { selectCartTotals, useCafeStore } from '@/store/cafe-store';

const HERO_CATEGORY_SHORTCUTS = [
  { id: 'cat-coffee', label: 'HOT COFFEE', slug: 'coffee', icon: Coffee },
  { id: 'cat-juice', label: 'DRINKS', slug: 'juice-spris', icon: Wine },
  { id: 'cat-tea', label: 'HOT TEAS', slug: 'tea', icon: Leaf },
  { id: 'cat-breakfast', label: 'BAKERY', slug: 'breakfast', icon: Croissant },
] as const;

const HERO_SLIDES = [
  {
    id: 'slide-1',
    productSlug: 'iced-cafe-latte',
    image: PRODUCT_IMAGE_MAP['iced-cafe-latte'],
    title: 'Choose what you love',
    subtitle: 'Find your daily handcrafted pour',
    highlightedShortcutIdx: 1,
  },
  {
    id: 'slide-2',
    productSlug: 'buna-traditional',
    image: PRODUCT_IMAGE_MAP['buna-traditional'],
    title: 'Ceremonial Buna roast',
    subtitle: 'Slow-brewed Sidama & Yirgacheffe',
    highlightedShortcutIdx: 0,
  },
  {
    id: 'slide-3',
    productSlug: 'ginger-tea',
    image: PRODUCT_IMAGE_MAP['ginger-tea'],
    title: 'Warm botanical steeps',
    subtitle: 'Fresh ginger, cinnamon & highland honey',
    highlightedShortcutIdx: 2,
  },
  {
    id: 'slide-4',
    productSlug: 'butter-croissant',
    image: PRODUCT_IMAGE_MAP['butter-croissant'],
    title: 'Fresh morning bakehouse',
    subtitle: 'Flaky croissants & warm Chechebsa',
    highlightedShortcutIdx: 3,
  },
] as const;

export function HomeScreen() {
  const session = useCafeStore((s) => s.session);
  const cart = useCafeStore((s) => s.cart);
  const [activeSlide, setActiveSlide] = useState(0);
  const [qrOpen, setQrOpen] = useState(false);

  const cartTotals = selectCartTotals(cart);
  const currentSlide = HERO_SLIDES[activeSlide] ?? HERO_SLIDES[0];
  const isPaused = session.status === 'BILL_REQUESTED';

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-8">
        {/* Top Brand Bar matching Landing Page reference */}
        <header className="flex items-center justify-between px-4 pt-4 pb-2 safe-pt">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label="Open table QR scanner"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6DDD1] bg-[#EFE9DF] text-[#1C1512]"
            >
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-bold tracking-[0.06em] text-[#1C1512] uppercase">
                  BUNA HOUSE
                </span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    isPaused ? 'bg-[#C86D51]' : 'bg-[#256D47]'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="text-xs font-medium text-[#6F635B]">
                Table {session.tableNumber} • {session.branchName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/cart"
              aria-label={`View table order (${cartTotals.itemCount} items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#EAE2D7] bg-white text-[#1C1512] shadow-xs"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {cartTotals.itemCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C86D51] px-1 text-[10px] font-bold text-white tabular-nums">
                  {cartTotals.itemCount}
                </span>
              ) : (
                <span
                  className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#C86D51]"
                  aria-hidden="true"
                />
              )}
            </Link>
          </div>
        </header>

        {/* Hero Title */}
        <section className="px-5 pt-3 pb-4 text-center">
          <h1 className="text-[32px] leading-[1.12] font-extrabold tracking-tight text-[#1C1512]">
            Smooth Out
            <br />
            Your Everyday
          </h1>
          <p className="mt-2 text-xs font-medium text-[#6F635B]">
            Welcome to Buna House • Specialty Roastery
          </p>
        </section>

        <main className="flex-1 space-y-3.5 px-4">
          {isPaused && <PausedOrderingBanner />}

          {/* Deep Forest Green Hero Carousel */}
          <section
            aria-label="Featured drinks carousel"
            className="relative overflow-hidden rounded-[28px] bg-[#0D3B2C] px-4 pt-5 pb-5 text-white shadow-lg"
          >
            {/* Tilted decorative arches matching Landing Page reference */}
            <div
              className="pointer-events-none absolute top-28 -left-4 h-44 w-24 -rotate-12 rounded-3xl bg-[#164D3A]/65"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute top-28 -right-4 h-44 w-24 rotate-12 rounded-3xl bg-[#164D3A]/65"
              aria-hidden="true"
            />

            {/* 4 Category Shortcut Circles */}
            <div className="relative z-10 grid grid-cols-4 gap-2">
              {HERO_CATEGORY_SHORTCUTS.map((cat, idx) => {
                const Icon = cat.icon;
                const isHighlighted = idx === currentSlide.highlightedShortcutIdx;
                return (
                  <Link
                    key={cat.id}
                    href={`/menu?category=${cat.slug}`}
                    className="group flex flex-col items-center gap-1.5 text-center"
                  >
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform group-active:scale-95 ${
                        isHighlighted
                          ? 'bg-[#F7EFE6] text-[#0D3B2C] ring-2 ring-[#9FD2B0] ring-offset-2 ring-offset-[#0D3B2C]'
                          : 'bg-[#F7EFE6] text-[#6B3F28]'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[9px] font-bold tracking-[0.06em] text-[#E6F0EC] uppercase">
                      {cat.label}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Featured Drink Cutout */}
            <div className="relative z-10 mt-5 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous featured beverage"
                onClick={() =>
                  setActiveSlide(
                    (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
                  )
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#F7EFE6] hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <Link
                href={`/menu/${currentSlide.productSlug}`}
                className="relative mx-auto h-48 w-48 transition-transform active:scale-[0.98]"
              >
                <Image
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  fill
                  sizes="192px"
                  className="object-contain drop-shadow-2xl"
                  priority
                />
              </Link>

              <button
                type="button"
                aria-label="Next featured beverage"
                onClick={() =>
                  setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)
                }
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#F7EFE6] hover:bg-white/20"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="relative z-10 mt-3 text-center">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {currentSlide.title}
              </h2>
              <p className="mt-1 text-xs text-[#CFE1DA]">{currentSlide.subtitle}</p>

              {/* Carousel Dots */}
              <div
                className="mt-3.5 flex items-center justify-center gap-1.5"
                role="tablist"
                aria-label="Hero slides"
              >
                {HERO_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeSlide}
                    aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === activeSlide
                        ? 'w-4 bg-white'
                        : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* Table Session Card */}
          <div className="flex items-center justify-between rounded-2xl border border-[#EAE2D7] bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isPaused ? 'bg-[#C86D51]' : 'bg-[#256D47]'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#1C1512]">
                Order directly from Table {session.tableNumber}
              </span>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isPaused
                  ? 'bg-[#FDF1ED] text-[#8E3E26]'
                  : 'bg-[#EAF4EE] text-[#256D47]'
              }`}
            >
              {isPaused ? 'Bill Requested' : 'Active Session'}
            </span>
          </div>

          {/* HOW IT WORKS */}
          <section className="rounded-[22px] border border-[#EAE2D7] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#6F635B] uppercase">
                <Info className="h-3.5 w-3.5 text-[#8D8179]" aria-hidden="true" />
                HOW IT WORKS
              </h2>
              <span className="text-[11px] font-medium text-[#8D8179]">
                No app needed
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#FAF7F2] p-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1512] text-[11px] font-bold text-white">
                  1
                </span>
                <p className="mt-2 text-xs font-bold text-[#1C1512]">Order Menu</p>
                <p className="mt-0.5 text-[10px] leading-snug text-[#6F635B]">
                  Browse &amp; send items to table
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] p-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1512] text-[11px] font-bold text-white">
                  2
                </span>
                <p className="mt-2 text-xs font-bold text-[#1C1512]">Verification</p>
                <p className="mt-0.5 text-[10px] leading-snug text-[#6F635B]">
                  Barista prepares fresh roast
                </p>
              </div>
              <div className="rounded-2xl bg-[#FAF7F2] p-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1512] text-[11px] font-bold text-white">
                  3
                </span>
                <p className="mt-2 text-xs font-bold text-[#1C1512]">Settle Up</p>
                <p className="mt-0.5 text-[10px] leading-snug text-[#6F635B]">
                  Pay via Telebirr or counter
                </p>
              </div>
            </div>
          </section>

          {/* Digital Gazettes & Culture */}
          <Link
            href="/read"
            className="flex items-center justify-between gap-3 rounded-[20px] border border-[#EAE2D7] bg-white p-3.5 shadow-xs transition-colors hover:bg-[#FDFBF7]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2E6] text-[#A25B33]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1C1512]">
                  Digital Gazettes &amp; Culture
                </p>
                <p className="text-xs text-[#6F635B]">
                  Complimentary reading while you sip
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#8D8179]" />
          </Link>

          {/* Explore Full Menu CTA */}
          <Link
            href="/menu"
            className="flex min-h-[54px] w-full items-center justify-between rounded-full bg-[#110D0B] px-5 text-white shadow-lg transition-transform active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <UtensilsCrossed className="h-4 w-4 text-[#F7EFE6]" aria-hidden="true" />
              Explore Full Menu
            </span>
            <span className="text-xs font-bold tracking-[0.08em] text-[#F7EFE6] uppercase">
              ORDER NOW →
            </span>
          </Link>
        </main>

        <footer className="mt-6 px-4 text-center">
          <p className="text-[11px] font-medium text-[#8D8179]">
            Buna House Specialty Coffee • Addis Ababa
          </p>
        </footer>

        <QrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} />
      </div>
    </SessionGate>
  );
}
