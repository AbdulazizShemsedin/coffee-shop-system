'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, ReceiptText, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useCafeStore } from '@/store/cafe-store';

export function BottomNav() {
  const pathname = usePathname();
  const orders = useCafeStore((s) => s.orders);

  const activeOrderCount = orders.filter((o) => o.status !== 'CANCELLED').length;

  const items = [
    { href: '/menu', label: 'Menu', icon: UtensilsCrossed },
    { href: '/read', label: 'Read', icon: BookOpen },
    {
      href: '/orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: activeOrderCount > 0 ? activeOrderCount : undefined,
    },
    { href: '/bill', label: 'Bill', icon: ReceiptText },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-[428px] -translate-x-1/2 safe-pb"
    >
      <ul className="grid h-[62px] grid-cols-4 items-center rounded-full bg-[#241610] px-2 shadow-2xl">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex justify-center">
              <Link
                href={item.href}
                className={`relative flex h-12 w-full max-w-[76px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#4A4139] text-[#B6E3B0]'
                    : 'text-[#C8BCB4] hover:text-white'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    className={`h-[18px] w-[18px] ${
                      isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'
                    }`}
                    aria-hidden="true"
                  />
                  {item.badge !== undefined && (
                    <span
                      aria-label={`${item.badge} orders`}
                      className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2D7E4E] px-1 text-[10px] font-bold text-white tabular-nums shadow-xs"
                    >
                      {item.badge}
                    </span>
                  )}
                </span>
                <span
                  className={`text-[10px] leading-none ${
                    isActive ? 'font-bold text-[#F4F7F2]' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
