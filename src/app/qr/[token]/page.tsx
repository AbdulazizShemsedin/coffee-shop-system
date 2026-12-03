'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useCafeStore } from '@/store/cafe-store';

export default function QrResolvePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const scanQrCode = useCafeStore((s) => s.scanQrCode);

  useEffect(() => {
    const resolve = async () => {
      const token = params?.token ?? '';
      const res = await scanQrCode(token);
      if (res.session?.status === 'INVALID_QR' || res.session?.status === 'EXPIRED') {
        router.replace('/session/invalid-qr');
        return;
      }
      if (res.session?.status === 'ENDED') {
        router.replace('/session/ended');
        return;
      }
      router.replace('/');
    };
    void resolve();
  }, [params?.token, scanQrCode, router]);

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#FAF7F2] px-6 text-center">
      <p className="text-sm font-medium text-[#6F635B]">
        Verifying Buna House table QR code...
      </p>
    </main>
  );
}
