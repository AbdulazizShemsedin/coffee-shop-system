import { OrderConfirmationScreen } from '@/features/orders/OrderConfirmationScreen';

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderConfirmationScreen orderId={id} />;
}
