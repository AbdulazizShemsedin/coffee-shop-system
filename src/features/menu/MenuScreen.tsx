'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Star, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SessionGate } from '@/components/sessions/SessionGate';
import { PausedOrderingBanner } from '@/components/ui/PausedOrderingBanner';
import { formatEtb, formatShortEtb } from '@/lib/formatting/currency';
import { selectCartTotals, useCafeStore } from '@/store/cafe-store';
import { Product } from '@/types/domain';

function CoffeeBeansAccent() {
  return (
    <span className="mb-1 inline-flex items-center gap-1" aria-hidden="true">
      <span className="inline-block h-2.5 w-1.5 rotate-12 rounded-full bg-[#6A3F25]" />
      <span className="inline-block h-2.5 w-1.5 -rotate-12 rounded-full bg-[#4A2A17]" />
    </span>
  );
}

interface EditorialMenuRowProps {
  product: Product;
  imageSide: 'left' | 'right';
  isOrderingPaused: boolean;
  showDescription?: boolean;
}

function EditorialMenuRow({
  product,
  imageSide,
  isOrderingPaused,
  showDescription = true,
}: EditorialMenuRowProps) {
  const isDisabled = product.isSoldOut || isOrderingPaused;

  const textBlock = (
    <div
      className={`min-w-0 ${imageSide === 'left' ? 'pl-1' : 'pr-1'} ${
        product.isSoldOut ? 'opacity-45' : ''
      }`}
    >
      {product.hasBeanBadge && <CoffeeBeansAccent />}
      <Link href={`/menu/${product.slug}`} className="block">
        <h3
          className={`font-serif-editorial text-[23px] leading-[1.08] font-bold tracking-tight text-[#1C1512] ${
            product.slug === 'buna-traditional' ? 'italic' : ''
          }`}
        >
          {product.name}
        </h3>
      </Link>
      {showDescription && product.description && (
        <p className="mt-1.5 text-[12px] leading-snug text-[#6F635B]">
          {product.description}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <span className="text-[18px] font-bold text-[#1C1512] tabular-nums">
          {formatShortEtb(product.basePriceMinor)}
        </span>
        {product.servingBadge && (
          <span className="text-[10px] font-semibold tracking-wider text-[#8D8179] uppercase">
            {product.servingBadge}
          </span>
        )}
      </div>

      <div className="mt-3">
        {isDisabled ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex h-[34px] cursor-not-allowed items-center rounded-full bg-[#ACA49D] px-5 text-xs font-semibold text-white"
          >
            Order +
          </button>
        ) : (
          <Link
            href={`/menu/${product.slug}`}
            className="inline-flex h-[34px] items-center rounded-full bg-[#1C1512] px-5 text-xs font-semibold text-white shadow-xs transition-transform active:scale-95"
          >
            Order +
          </Link>
        )}
      </div>
    </div>
  );

  const imageBlock = (
    <Link
      href={`/menu/${product.slug}`}
      className={`relative h-[138px] w-[138px] sm:h-[148px] sm:w-[148px] ${
        imageSide === 'right' ? 'justify-self-end' : 'justify-self-start'
      }`}
    >
      <Image
        src={product.imagePath}
        alt={product.name}
        fill
        sizes="148px"
        className={`object-contain ${
          product.isSoldOut ? 'opacity-45 grayscale' : ''
        }`}
      />
      {product.isSoldOut && (
        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ECEAE6] px-3 py-1 text-[10px] font-bold tracking-wider text-[#4F4742] uppercase shadow-xs">
          SOLD OUT
        </span>
      )}
    </Link>
  );

  return (
    <article
      data-testid={`menu-item-${product.slug}`}
      className="relative z-10 grid grid-cols-2 items-center gap-3 py-1"
    >
      {imageSide === 'left' ? (
        <>
          {imageBlock}
          {textBlock}
        </>
      ) : (
        <>
          {textBlock}
          {imageBlock}
        </>
      )}
    </article>
  );
}

export function MenuScreen() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get('category') ?? 'coffee';

  const session = useCafeStore((s) => s.session);
  const categories = useCafeStore((s) => s.categories);
  const products = useCafeStore((s) => s.products);
  const cart = useCafeStore((s) => s.cart);

  const [activeCategorySlug, setActiveCategorySlug] = useState(initialSlug);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const param = searchParams.get('category');
    if (param && categories.some((c) => c.slug === param)) {
      setActiveCategorySlug(param);
      const target = sectionRefs.current[param];
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [searchParams, categories]);

  const isOrderingPaused = session.status === 'BILL_REQUESTED';
  const cartTotals = selectCartTotals(cart);

  const weeklySpecial = useMemo(
    () => products.find((p) => p.isWeeklySpecial) ?? products[0],
    [products],
  );

  const hotCoffeeItems = useMemo(
    () =>
      products.filter(
        (p) => p.categoryId === 'cat-coffee' && p.subSection === 'Hot Classics',
      ),
    [products],
  );
  const icedCoffeeItems = useMemo(
    () =>
      products.filter(
        (p) =>
          p.categoryId === 'cat-coffee' &&
          p.subSection === 'ICED Coffee Selection' &&
          !p.isWeeklySpecial,
      ),
    [products],
  );
  const hotTeaItems = useMemo(
    () =>
      products.filter(
        (p) => p.categoryId === 'cat-tea' && p.subSection === 'Hot Teas',
      ),
    [products],
  );
  const icedTeaItems = useMemo(
    () =>
      products.filter(
        (p) => p.categoryId === 'cat-tea' && p.subSection === 'ICED Fruit Teas',
      ),
    [products],
  );
  const juiceItems = useMemo(
    () => products.filter((p) => p.categoryId === 'cat-juice' && !p.isAddOn),
    [products],
  );
  const breakfastItems = useMemo(
    () => products.filter((p) => p.categoryId === 'cat-breakfast' && !p.isAddOn),
    [products],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products.filter(
      (p) =>
        !p.isAddOn &&
        (p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)),
    );
  }, [products, searchQuery]);

  const handleCategorySelect = (slug: string) => {
    setActiveCategorySlug(slug);
    setSearchQuery('');
    const target = sectionRefs.current[slug];
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const showJuiceSection = activeCategorySlug === 'juice-spris';
  const showBreakfastSection = activeCategorySlug === 'breakfast';
  const showCoffeeSections = activeCategorySlug === 'coffee';
  const showTeaSections =
    activeCategorySlug === 'coffee' || activeCategorySlug === 'tea';

  return (
    <SessionGate>
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF7F2] pb-[176px]">
        {/* Top Weekly Rotation Header */}
        <header className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 safe-pt">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[#4E5A4F] uppercase hover:text-[#1C1512]"
          >
            <span className="h-2 w-2 rounded-full bg-[#3B6B4B]" aria-hidden="true" />
            WEEKLY ROTATION
          </Link>
          <span className="rounded-full bg-[#EFE7DC] px-2.5 py-1 text-[10px] font-semibold text-[#4B423D]">
            Smooth Bar • Limited Edition
          </span>
        </header>

        <main className="space-y-5">
          {/* Ordering is Paused Banner (Additional Requirement #5) */}
          {isOrderingPaused && (
            <div className="px-4">
              <PausedOrderingBanner />
            </div>
          )}

          {/* Weekly Special Card */}
          {weeklySpecial && (
            <section aria-label="Weekly Special" className="px-4">
              <div className="flex items-baseline justify-between">
                <h1 className="text-[28px] leading-none tracking-tight text-[#1C1512]">
                  <span className="font-bold uppercase">WEEKLY </span>
                  <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                    Special
                  </span>
                </h1>
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  aria-label="Search menu items"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE2D7] bg-white text-[#1C1512]"
                >
                  {searchOpen ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {searchOpen && (
                <div className="mt-3">
                  <label htmlFor="menu-search-input" className="sr-only">
                    Search menu items
                  </label>
                  <input
                    id="menu-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search coffee, tea, juice, breakfast..."
                    className="min-h-[42px] w-full rounded-full border border-[#DDD3C5] bg-white px-4 text-sm text-[#1C1512] outline-none focus:border-[#1C1512]"
                  />
                </div>
              )}

              <Link
                href={`/menu/${weeklySpecial.slug}`}
                className="relative mt-3 block rounded-[22px] border border-[#EBDCC9] bg-gradient-to-br from-[#FDF8F1] via-[#F9EFE3] to-[#F3E2D0] p-4 shadow-sm transition-transform active:scale-[0.99]"
              >
                <div className="grid grid-cols-[1.08fr_0.92fr] items-center gap-2">
                  <div className="space-y-2 pr-1">
                    <span className="inline-flex h-6 w-10 items-center justify-center rounded-full bg-[#241914] text-[#F7EFE6]">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-[22px] leading-[1.08] font-bold text-[#1C1512]">
                        Iced Cafe
                        <span className="block font-serif-editorial italic font-normal text-[#3B5943]">
                          Latte
                        </span>
                      </h2>
                      <p className="mt-2 text-[11px] leading-relaxed text-[#5F544D]">
                        {weeklySpecial.description}
                      </p>
                    </div>
                    <p className="pt-1 text-xl font-bold text-[#1C1512] tabular-nums">
                      {formatShortEtb(weeklySpecial.basePriceMinor)}
                    </p>
                  </div>

                  <div className="relative h-44 w-full">
                    <Image
                      src={weeklySpecial.imagePath}
                      alt={weeklySpecial.name}
                      fill
                      sizes="170px"
                      className="object-contain drop-shadow-md"
                      priority
                    />
                  </div>
                </div>
              </Link>
            </section>
          )}

          {/* Category Filter Pills — solid opaque background so scrolled items never bleed through */}
          <div
            role="tablist"
            aria-label="Menu categories"
            className="no-scrollbar sticky top-0 z-20 flex gap-2 overflow-x-auto bg-[#FAF7F2] px-4 py-2.5"
          >
            {categories.map((cat) => {
              const active = cat.slug === activeCategorySlug && !searchQuery;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(cat.slug)}
                  className={`min-h-[36px] shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#1C1512] text-white shadow-xs'
                      : 'border border-[#EAE2D7] bg-white text-[#6F635B] hover:text-[#1C1512]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Search Results Mode OR Continuous Editorial Menu */}
          {searchQuery.trim() ? (
            <section className="space-y-5 px-4">
              {searchResults.length === 0 ? (
                <div className="rounded-[22px] border border-[#EAE2D7] bg-white px-5 py-10 text-center">
                  <p className="font-serif-editorial text-lg font-semibold text-[#1C1512]">
                    No items match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-3 rounded-full bg-[#1C1512] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Back to Full Menu
                  </button>
                </div>
              ) : (
                searchResults.map((product, idx) => (
                  <EditorialMenuRow
                    key={product.id}
                    product={product}
                    imageSide={idx % 2 === 0 ? 'right' : 'left'}
                    isOrderingPaused={isOrderingPaused}
                  />
                ))
              )}
            </section>
          ) : (
            <div className="space-y-0">
              {/* 1. HOT COFFEE CLASSICS (Clean asymmetric rows on #FAF7F2 cream) */}
              {showCoffeeSections && (
                <>
                  <section
                    id="section-coffee"
                    ref={(el) => {
                      sectionRefs.current['coffee'] = el;
                    }}
                    aria-label="Hot Coffee"
                    className="space-y-6 px-5 pt-2 pb-7"
                  >
                    {hotCoffeeItems.map((product, idx) => (
                      <EditorialMenuRow
                        key={product.id}
                        product={product}
                        imageSide={idx % 2 === 0 ? 'right' : 'left'}
                        isOrderingPaused={isOrderingPaused}
                        showDescription={false}
                      />
                    ))}
                  </section>

                  {/* 2. CHILLED & CRAFTED — ICED COFFEE SELECTION (Diagonal peach split) */}
                  <section
                    aria-label="Iced Coffee Selection"
                    className="relative overflow-hidden px-5 pt-5 pb-8"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#F4E6D9]"
                      style={{
                        clipPath: 'polygon(100% 0, 100% 100%, 0 100%, 0 58%)',
                      }}
                    />

                    <div className="relative z-10 border-t border-[#E6DDD1] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#4E5A4F] uppercase">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#3B6B4B]" />
                          CHILLED &amp; CRAFTED
                        </span>
                        <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B423D]">
                          16 oz Chilled
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-[24px] leading-tight tracking-tight text-[#1C1512]">
                        <span className="font-bold">ICED </span>
                        <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                          Coffee Selection
                        </span>
                      </h2>
                    </div>

                    <div className="relative z-10 mt-6 space-y-6">
                      {icedCoffeeItems.map((product, idx) => (
                        <EditorialMenuRow
                          key={product.id}
                          product={product}
                          imageSide={idx % 2 === 0 ? 'left' : 'right'}
                          isOrderingPaused={isOrderingPaused}
                        />
                      ))}
                    </div>
                  </section>
                </>
              )}

              {/* 3. HOT TEAS & 4. ICED FRUIT TEAS */}
              {showTeaSections && (
                <>
                  <section
                    id="section-tea"
                    ref={(el) => {
                      sectionRefs.current['tea'] = el;
                    }}
                    aria-label="Hot Teas"
                    className="bg-[#F6ECE1] px-5 pt-5 pb-8"
                  >
                    <div className="border-t border-[#E6DDD1] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#4E5A4F] uppercase">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#3B6B4B]" />
                          ARTISANAL &amp; HERBAL
                        </span>
                        <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B423D]">
                          Steeped to Order
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-[24px] leading-tight tracking-tight text-[#1C1512]">
                        <span className="font-bold">HOT </span>
                        <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                          Tea Selection
                        </span>
                      </h2>
                    </div>

                    <div className="mt-6 space-y-6">
                      {hotTeaItems.map((product, idx) => (
                        <EditorialMenuRow
                          key={product.id}
                          product={product}
                          imageSide={idx % 2 === 0 ? 'right' : 'left'}
                          isOrderingPaused={isOrderingPaused}
                        />
                      ))}
                    </div>
                  </section>

                  <section
                    aria-label="Iced Fruit Teas"
                    className="relative overflow-hidden bg-[#FAF7F2] px-5 pt-5 pb-8"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[#F6ECE1]"
                      style={{
                        clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 76%)',
                      }}
                    />

                    <div className="relative z-10 border-t border-[#E6DDD1] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#4E5A4F] uppercase">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#3B6B4B]" />
                          REFRESHING &amp; FRUITY
                        </span>
                        <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B423D]">
                          16 oz Chilled
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-[24px] leading-tight tracking-tight text-[#1C1512]">
                        <span className="font-bold">ICED </span>
                        <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                          Fruit Teas
                        </span>
                      </h2>
                    </div>

                    <div className="relative z-10 mt-6 space-y-6">
                      {icedTeaItems.map((product, idx) => (
                        <EditorialMenuRow
                          key={product.id}
                          product={product}
                          imageSide={idx % 2 === 0 ? 'left' : 'right'}
                          isOrderingPaused={isOrderingPaused}
                        />
                      ))}
                    </div>
                  </section>
                </>
              )}

              {/* 5. JUICE & SPRIS (shown when Juice & Spris pill is selected) */}
              {showJuiceSection && (
                <section
                  id="section-juice-spris"
                  ref={(el) => {
                    sectionRefs.current['juice-spris'] = el;
                  }}
                  aria-label="Juice and Spris"
                  className="bg-[#FAF7F2] px-5 pt-4 pb-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#4E5A4F] uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3B6B4B]" />
                      FRESH PRESSED
                    </span>
                    <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B423D]">
                      Seasonal Fruit
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-[24px] leading-tight tracking-tight text-[#1C1512]">
                    <span className="font-bold">JUICE &amp; </span>
                    <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                      Spris Selection
                    </span>
                  </h2>
                  <div className="mt-6 space-y-6">
                    {juiceItems.map((product, idx) => (
                      <EditorialMenuRow
                        key={product.id}
                        product={product}
                        imageSide={idx % 2 === 0 ? 'right' : 'left'}
                        isOrderingPaused={isOrderingPaused}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* 6. BREAKFAST (shown when Breakfast pill is selected) */}
              {showBreakfastSection && (
                <section
                  id="section-breakfast"
                  ref={(el) => {
                    sectionRefs.current['breakfast'] = el;
                  }}
                  aria-label="Breakfast and Bakery"
                  className="bg-[#FAF7F2] px-5 pt-4 pb-10"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-[#4E5A4F] uppercase">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3B6B4B]" />
                      MORNING TABLE
                    </span>
                    <span className="rounded-full bg-[#EFE7DC] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B423D]">
                      Artisan Kitchen
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-[24px] leading-tight tracking-tight text-[#1C1512]">
                    <span className="font-bold">MORNING </span>
                    <span className="font-serif-editorial italic font-normal text-[#3B5943]">
                      Breakfast &amp; Bakery
                    </span>
                  </h2>
                  <div className="mt-6 space-y-6">
                    {breakfastItems.map((product, idx) => (
                      <EditorialMenuRow
                        key={product.id}
                        product={product}
                        imageSide={idx % 2 === 0 ? 'left' : 'right'}
                        isOrderingPaused={isOrderingPaused}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>

        {/* Floating View Order Bar — preserves clean 16px vertical gap above BottomNav */}
        {cartTotals.itemCount > 0 && (
          <div className="fixed bottom-[94px] left-1/2 z-30 w-[calc(100%-2rem)] max-w-[428px] -translate-x-1/2">
            <Link
              href="/cart"
              data-testid="floating-view-order"
              className="flex h-[50px] items-center justify-between rounded-[22px] bg-[#241610] px-3.5 text-white shadow-xl transition-transform active:scale-[0.99]"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-white text-xs font-bold text-[#1C1512] tabular-nums">
                  {cartTotals.itemCount}
                </span>
                <span className="text-[14px] font-semibold">View order</span>
              </span>
              <span className="text-[14px] font-bold tabular-nums">
                {formatEtb(cartTotals.totalMinor)}
              </span>
            </Link>
          </div>
        )}

        <BottomNav />
      </div>
    </SessionGate>
  );
}
