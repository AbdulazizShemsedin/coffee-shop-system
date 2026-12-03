'use client';

import Image from 'next/image';
import { ArrowLeft, ArrowRight, QrCode } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { STATE_ILLUSTRATION_MAP } from '@/lib/assets/catalog-assets';
import { QrScannerModal } from './QrScannerModal';
import { TableSessionStatus } from '@/types/domain';

interface SessionExceptionScreenProps {
  variant: Extract<TableSessionStatus, 'INVALID_QR' | 'EXPIRED' | 'ENDED'>;
  onBack?: () => void;
}

export function SessionExceptionScreen({
  variant,
  onBack,
}: SessionExceptionScreenProps) {
  const router = useRouter();
  const [scannerOpen, setScannerOpen] = useState(false);

  const isEnded = variant === 'ENDED';

  const pageTitle = isEnded ? 'Table Session Ended' : 'Invalid QR Code';
  const mainHeading = isEnded
    ? 'Your Table Session Ended'
    : 'Oops, Session Expired';
  const bodyCopy = isEnded
    ? 'Scan the QR code on your table again to keep ordering and reading.'
    : "This table's QR link was rotated or closed. Please ask staff for a new one, or scan once more.";
  const illustrationSrc = isEnded
    ? STATE_ILLUSTRATION_MAP.sessionEnded
    : STATE_ILLUSTRATION_MAP.invalidQr;
  const illustrationAlt = isEnded
    ? 'Illustration of a small table clock beside a potted plant'
    : 'Illustration of a spilled coffee cup';

  return (
    <div
      data-testid={isEnded ? 'session-ended-screen' : 'invalid-qr-screen'}
      className="flex min-h-[100dvh] flex-col bg-[#FAF7F2]"
    >
      {/* Top Navigation */}
      <header className="flex items-center gap-3 border-b border-[#EFE8DE] bg-white/80 px-4 py-3.5 safe-pt">
        <button
          type="button"
          onClick={() => {
            if (onBack) {
              onBack();
            } else {
              router.push('/');
            }
          }}
          aria-label="Go back"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#1C1512] hover:bg-[#F3ECE2]"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-sm font-bold tracking-tight text-[#1C1512]">
          {pageTitle}
        </h1>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
        <h2 className="max-w-[270px] text-[24px] leading-tight font-bold tracking-tight text-[#1C1512]">
          {mainHeading}
        </h2>

        <div className="relative mt-5 h-44 w-60">
          <Image
            src={illustrationSrc}
            alt={illustrationAlt}
            fill
            sizes="240px"
            className="object-contain"
            priority
          />
        </div>

        <p className="mt-4 max-w-[290px] text-xs leading-relaxed text-[#6F635B]">
          {bodyCopy}
        </p>

        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="mt-7 flex min-h-[50px] w-full max-w-[290px] items-center justify-between rounded-full bg-[#2B1C16] px-5 text-sm font-semibold text-white shadow-lg transition-transform active:scale-[0.99]"
        >
          <span className="w-4" aria-hidden="true" />
          <span className="inline-flex items-center gap-2">
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>Scan QR Code Again</span>
          </span>
          <ArrowRight className="h-4 w-4 opacity-80" aria-hidden="true" />
        </button>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onResolved={() => router.refresh()}
      />
    </div>
  );
}
