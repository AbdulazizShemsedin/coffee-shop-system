import { Suspense } from 'react';
import { ProductDetailScreen } from '@/features/products/ProductDetailScreen';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#FAF7F2] text-sm text-[#6F635B]">
          Loading item customization...
        </div>
      }
    >
      <ProductDetailScreen slug={slug} />
    </Suspense>
  );
}
