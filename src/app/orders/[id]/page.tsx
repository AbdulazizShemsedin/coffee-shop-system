import { OrderTrackingScreen } from '@/features/orders/OrderTrackingScreen';

export default async function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderTrackingScreen orderId={id} />;
}
