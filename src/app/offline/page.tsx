import Link from 'next/link';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF7F2] px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F6EFE6] text-[#1C1512]">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-serif-editorial text-2xl font-semibold text-[#1C1512]">
        You&apos;re Offline
      </h1>
      <p className="mt-2 max-w-[300px] text-sm leading-relaxed text-[#6F635B]">
        Your local cart and cached Buna House menu are preserved. Reconnect to send new
        orders, request staff, or settle your bill.
      </p>
      <div className="mt-6 flex flex-col gap-2.5 w-full max-w-[260px]">
        <Link
          href="/menu"
          className="flex min-h-[46px] items-center justify-center rounded-full bg-[#1C1512] px-5 text-sm font-semibold text-white"
        >
          Open Cached Menu
        </Link>
        <Link
          href="/cart"
          className="flex min-h-[46px] items-center justify-center rounded-full border border-[#DDD3C5] bg-white px-5 text-sm font-semibold text-[#1C1512]"
        >
          View Local Cart
        </Link>
      </div>
    </main>
  );
}
