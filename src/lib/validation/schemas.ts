import { z } from 'zod';

export const SeatColorSchema = z.enum(['terracotta', 'sage', 'rose', 'slate']);

export const TableSessionStatusSchema = z.enum([
  'ACTIVE',
  'BILL_REQUESTED',
  'EXPIRED',
  'ENDED',
  'INVALID_QR',
]);

export const OrderingStatusSchema = z.enum(['OPEN', 'PAUSED', 'CLOSED']);

export const OrderStatusSchema = z.enum([
  'WAITING',
  'PLACED',
  'PREPARING',
  'SERVED',
  'CANCELLED',
]);

export const PaymentMethodSchema = z.enum([
  'TELEBIRR',
  'CBE_BIRR',
  'OTHER_QR',
  'CASH',
]);

export const PaymentChannelSchema = z.enum(['ONLINE', 'COUNTER']);

export const BillingModeSchema = z.enum(['ALL_TABLE', 'BY_SEAT']);

export const TipPercentSchema = z.union([
  z.literal(0),
  z.literal(10),
  z.literal(15),
  z.literal(20),
]);

export const SelectedOptionSchema = z.object({
  groupId: z.string().min(1),
  groupName: z.string().min(1),
  optionId: z.string().min(1),
  optionLabel: z.string().min(1),
  priceDeltaMinor: z.number().int(),
});

export const CartItemInputSchema = z.object({
  productId: z.string().min(1),
  selectedOptions: z.array(SelectedOptionSchema),
  seatColors: z.array(SeatColorSchema).min(1, 'Select at least one table seat color'),
  quantity: z.number().int().min(1).max(20),
});

export const CreateOrderRequestSchema = z.object({
  sessionId: z.string().min(1),
  idempotencyKey: z.string().min(6),
  note: z.string().max(500, 'Barista note cannot exceed 500 characters').default(''),
  items: z.array(CartItemInputSchema).min(1, 'Your order cannot be empty'),
});

export const ScanQrRequestSchema = z.object({
  qrToken: z.string().trim().min(3, 'Enter or scan a valid table QR code'),
});

export const StaffAssistanceRequestSchema = z.object({
  sessionId: z.string().min(1),
  type: z.enum(['ASSISTANCE', 'BILL', 'REOPEN_TABLE']),
  message: z.string().trim().min(1).max(280),
});

export const CreatePaymentRequestSchema = z
  .object({
    sessionId: z.string().min(1),
    idempotencyKey: z.string().min(6),
    mode: BillingModeSchema,
    selectedSeatColors: z.array(SeatColorSchema),
    method: PaymentMethodSchema,
    channel: PaymentChannelSchema,
    tipPercent: TipPercentSchema,
    simulateOutcome: z
      .enum(['SUCCESS', 'GATEWAY_TIMEOUT', 'DECLINED', 'UNAVAILABLE', 'PENDING'])
      .optional(),
  })
  .refine(
    (data) => data.mode === 'ALL_TABLE' || data.selectedSeatColors.length > 0,
    {
      message: 'Select at least one seat color when paying by seat',
      path: ['selectedSeatColors'],
    },
  );
