'use client';

import { Camera, QrCode, X, AlertCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCafeStore } from '@/store/cafe-store';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  onResolved?: () => void;
}

const SAMPLE_TOKENS = [
  { token: 'BUNA-T12-LIVE', label: 'Table T12 (Active)', tone: 'valid' },
  { token: 'BUNA-T07-LIVE', label: 'Table T07 (Active)', tone: 'valid' },
  { token: 'BUNA-T12-OLD', label: 'Rotated / Expired QR', tone: 'invalid' },
  { token: 'BUNA-T12-CLOSED', label: 'Ended Table Session', tone: 'ended' },
] as const;

export function QrScannerModal({ open, onClose, onResolved }: QrScannerModalProps) {
  const scanQrCode = useCafeStore((s) => s.scanQrCode);
  const [tokenInput, setTokenInput] = useState('BUNA-T12-LIVE');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      setCameraError(null);
      setScanError(null);
    }
  }, [open]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleSubmitToken = async (rawToken: string) => {
    setScanError(null);
    setSubmitting(true);
    const res = await scanQrCode(rawToken);
    setSubmitting(false);
    if (!res.ok || !res.session) {
      setScanError(res.error ?? 'Could not validate QR code.');
      return;
    }
    stopCamera();
    onResolved?.();
    onClose();
  };

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera access is unavailable in this browser. Use the table QR code entry below.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Use native BarcodeDetector when available
      const win = window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      };
      if (win.BarcodeDetector) {
        const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
        const poll = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              await handleSubmitToken(codes[0].rawValue);
              return;
            }
          } catch {
            // Continue polling
          }
          if (streamRef.current) {
            requestAnimationFrame(() => void poll());
          }
        };
        requestAnimationFrame(() => void poll());
      }
    } catch {
      setCameraError(
        'Camera permission was denied or no camera was detected. Select or enter a QR code below.',
      );
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 p-3 sm:items-center"
    >
      <div className="max-h-[90dvh] w-full max-w-[430px] overflow-y-auto rounded-[28px] bg-[#FAF7F2] p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F3D2E] text-[#F7EFE6]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="qr-scanner-title"
                className="font-serif-editorial text-lg font-semibold text-[#1C1512]"
              >
                Scan Table QR Code
              </h2>
              <p className="text-xs text-[#6F635B]">
                Point at your table placard or enter code manually
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFE7DC] text-[#1C1512]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-[#EAE2D7] bg-[#1C1512]">
          {cameraActive ? (
            <div className="relative aspect-[4/3] w-full">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-dashed border-[#F7EFE6]/70" />
              <button
                type="button"
                onClick={stopCamera}
                className="absolute right-3 bottom-3 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium text-white"
              >
                Stop Camera
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 px-4 py-7 text-center text-[#F7EFE6]">
              <Camera className="h-8 w-8 text-[#C86D51]" />
              <p className="max-w-[260px] text-xs leading-relaxed text-[#E3D5CC]">
                Use your device camera to scan a Buna House table QR, or test with a
                table code below.
              </p>
              <button
                type="button"
                onClick={() => void startCamera()}
                className="min-h-[40px] rounded-full bg-[#F7EFE6] px-4 text-xs font-bold text-[#1C1512]"
              >
                Enable Camera Scanner
              </button>
            </div>
          )}
        </div>

        {cameraError && (
          <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FDF0F0] px-3 py-2 text-xs text-[#8F2828]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{cameraError}</span>
          </p>
        )}

        {scanError && (
          <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FDF0F0] px-3 py-2 text-xs text-[#8F2828]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{scanError}</span>
          </p>
        )}

        <form
          className="mt-4 space-y-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmitToken(tokenInput);
          }}
        >
          <label
            htmlFor="qr-token-input"
            className="block text-xs font-semibold text-[#1C1512]"
          >
            Table QR Code Token
          </label>
          <div className="flex gap-2">
            <input
              id="qr-token-input"
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="e.g. BUNA-T12-LIVE"
              className="min-h-[44px] flex-1 rounded-full border border-[#DDD3C5] bg-white px-4 text-sm font-medium text-[#1C1512] outline-none focus:border-[#1C1512]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-full bg-[#1C1512] px-5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Checking...' : 'Join'}
            </button>
          </div>
        </form>

        <div className="mt-4">
          <p className="text-[11px] font-semibold tracking-wider text-[#8D8179] uppercase">
            Quick Mock QR Presets
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SAMPLE_TOKENS.map((sample) => (
              <button
                key={sample.token}
                type="button"
                onClick={() => {
                  setTokenInput(sample.token);
                  void handleSubmitToken(sample.token);
                }}
                className="rounded-xl border border-[#EAE2D7] bg-white px-3 py-2 text-left transition-colors hover:border-[#1C1512]"
              >
                <span className="block text-xs font-semibold text-[#1C1512]">
                  {sample.label}
                </span>
                <span className="block text-[10px] font-mono text-[#8D8179]">
                  {sample.token}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
