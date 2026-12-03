import { PRICING_CONFIG } from '@/config/pricing';
import {
  BillingMode,
  BillLineItem,
  BillSummary,
  CartItem,
  Order,
  OrderItemRecord,
  PaymentAttempt,
  Product,
  SeatBreakdown,
  SeatColor,
  SelectedOptionItem,
  TableSession,
  TipPercent,
} from '@/types/domain';

const CANONICAL_SEATS: SeatColor[] = ['terracotta', 'sage', 'rose', 'slate'];

export function buildCartConfigKey(
  productId: string,
  selectedOptions: SelectedOptionItem[],
  seatColors: SeatColor[],
): string {
  const optKey = [...selectedOptions]
    .sort((a, b) => `${a.groupId}:${a.optionId}`.localeCompare(`${b.groupId}:${b.optionId}`))
    .map((o) => `${o.groupId}=${o.optionId}`)
    .join('|');
  const seatKey = [...seatColors].sort().join(',');
  return `${productId}::${optKey}::${seatKey}`;
}

export function calculateUnitPriceMinor(
  basePriceMinor: number,
  selectedOptions: SelectedOptionItem[],
): number {
  const delta = selectedOptions.reduce((sum, opt) => sum + opt.priceDeltaMinor, 0);
  return Math.max(0, basePriceMinor + delta);
}

export function calculateLineTotalMinor(unitTotalMinor: number, quantity: number): number {
  return unitTotalMinor * Math.max(1, quantity);
}

export function buildCartItem(
  id: string,
  product: Product,
  selectedOptions: SelectedOptionItem[],
  seatColors: SeatColor[],
  quantity: number,
): CartItem {
  const normalizedSeats = CANONICAL_SEATS.filter((s) => seatColors.includes(s));
  const finalSeats: SeatColor[] = normalizedSeats.length > 0 ? normalizedSeats : ['terracotta'];
  const unitTotalMinor = calculateUnitPriceMinor(product.basePriceMinor, selectedOptions);
  const lineTotalMinor = calculateLineTotalMinor(unitTotalMinor, quantity);

  return {
    id,
    configKey: buildCartConfigKey(product.id, selectedOptions, finalSeats),
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    productImage: product.imagePath,
    unitBasePriceMinor: product.basePriceMinor,
    selectedOptions,
    seatColors: finalSeats,
    quantity,
    unitTotalMinor,
    lineTotalMinor,
  };
}

export function calculateCartTotals(items: CartItem[]): {
  itemCount: number;
  subtotalMinor: number;
  totalMinor: number;
} {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalMinor = items.reduce((sum, item) => sum + item.lineTotalMinor, 0);
  return {
    itemCount,
    subtotalMinor,
    totalMinor: subtotalMinor,
  };
}

/**
 * Splits an integer lineTotalMinor across assigned seat colors deterministically
 * so that the sum across all seats always equals lineTotalMinor exactly.
 */
export function splitAmountAcrossSeats(
  amountMinor: number,
  seatColors: SeatColor[],
): Record<SeatColor, number> {
  const result: Record<SeatColor, number> = {
    terracotta: 0,
    sage: 0,
    rose: 0,
    slate: 0,
  };
  const ordered = CANONICAL_SEATS.filter((s) => seatColors.includes(s));
  if (ordered.length === 0) {
    result.terracotta = amountMinor;
    return result;
  }
  const baseShare = Math.floor(amountMinor / ordered.length);
  const remainder = amountMinor % ordered.length;
  ordered.forEach((seat, idx) => {
    result[seat] = baseShare + (idx < remainder ? 1 : 0);
  });
  return result;
}

export function extractIncludedTaxes(grossMinor: number): {
  includedVatMinor: number;
  includedServiceMinor: number;
} {
  if (!PRICING_CONFIG.pricesIncludeTaxAndService || grossMinor <= 0) {
    return { includedVatMinor: 0, includedServiceMinor: 0 };
  }
  const combinedMultiplier =
    100 + PRICING_CONFIG.vatPercent + PRICING_CONFIG.serviceChargePercent;
  const netMinor = Math.round((grossMinor * 100) / combinedMultiplier);
  const includedServiceMinor = Math.round(
    (netMinor * PRICING_CONFIG.serviceChargePercent) / 100,
  );
  const includedVatMinor = Math.max(0, grossMinor - netMinor - includedServiceMinor);
  return { includedVatMinor, includedServiceMinor };
}

export function calculateTipMinor(subtotalMinor: number, tipPercent: TipPercent): number {
  if (subtotalMinor <= 0 || tipPercent === 0) return 0;
  return Math.round((subtotalMinor * tipPercent) / 100);
}

export function calculateBillSummary(params: {
  session: TableSession;
  orders: Order[];
  payments: PaymentAttempt[];
  mode: BillingMode;
  selectedSeats: SeatColor[];
  tipPercent: TipPercent;
}): BillSummary {
  const { session, orders, payments, mode, selectedSeats, tipPercent } = params;

  const billableOrders = orders.filter((o) => o.status !== 'CANCELLED');
  const allOrderItems: Array<{ orderId: string; item: OrderItemRecord }> = [];
  for (const order of billableOrders) {
    for (const item of order.items) {
      allOrderItems.push({ orderId: order.id, item });
    }
  }

  // Seat breakdown across all billable table items
  const seatTotals: Record<SeatColor, { count: number; amountMinor: number }> = {
    terracotta: { count: 0, amountMinor: 0 },
    sage: { count: 0, amountMinor: 0 },
    rose: { count: 0, amountMinor: 0 },
    slate: { count: 0, amountMinor: 0 },
  };

  for (const { item } of allOrderItems) {
    const shares = splitAmountAcrossSeats(item.lineTotalMinor, item.seatColors);
    for (const seat of item.seatColors) {
      seatTotals[seat].count += item.quantity;
      seatTotals[seat].amountMinor += shares[seat];
    }
  }

  const seatBreakdowns: SeatBreakdown[] = CANONICAL_SEATS.map((seat) => ({
    seat,
    itemCount: seatTotals[seat].count,
    amountMinor: seatTotals[seat].amountMinor,
  })).filter((b) => b.itemCount > 0 || b.amountMinor > 0);

  const activeSeats: SeatColor[] =
    mode === 'BY_SEAT'
      ? selectedSeats.length > 0
        ? selectedSeats
        : seatBreakdowns[0]
          ? [seatBreakdowns[0].seat]
          : []
      : CANONICAL_SEATS;

  const lineItems: BillLineItem[] = [];
  let subtotalMinor = 0;
  let totalItemCount = 0;

  for (const { orderId, item } of allOrderItems) {
    if (mode === 'ALL_TABLE') {
      lineItems.push({
        orderItemId: item.id,
        orderId,
        productName: item.productName,
        summaryText: item.summaryText,
        quantity: item.quantity,
        seatColors: item.seatColors,
        fullLineTotalMinor: item.lineTotalMinor,
        payableMinor: item.lineTotalMinor,
        isSharedAcrossSeats: item.seatColors.length > 1,
      });
      subtotalMinor += item.lineTotalMinor;
      totalItemCount += item.quantity;
    } else {
      const shares = splitAmountAcrossSeats(item.lineTotalMinor, item.seatColors);
      const matchingSeats = item.seatColors.filter((s) => activeSeats.includes(s));
      if (matchingSeats.length > 0) {
        const payableMinor = matchingSeats.reduce((sum, s) => sum + shares[s], 0);
        lineItems.push({
          orderItemId: item.id,
          orderId,
          productName: item.productName,
          summaryText: item.summaryText,
          quantity: item.quantity,
          seatColors: item.seatColors,
          fullLineTotalMinor: item.lineTotalMinor,
          payableMinor,
          isSharedAcrossSeats: item.seatColors.length > 1,
        });
        subtotalMinor += payableMinor;
        totalItemCount += item.quantity;
      }
    }
  }

  const tableSubtotalMinor = billableOrders.reduce((sum, o) => sum + o.totalMinor, 0);
  const successfulPayments = payments.filter(
    (p) => p.sessionId === session.id && p.status === 'SUCCESSFUL',
  );
  const totalPaidTableMinor = successfulPayments.reduce((sum, p) => sum + p.subtotalMinor, 0);
  const tableRemainingMinor = Math.max(0, tableSubtotalMinor - totalPaidTableMinor);

  // If paying full table, outstanding reflects remaining unpaid balance; if paying by seat, cap at remaining table balance
  const effectiveSubtotalMinor =
    mode === 'ALL_TABLE'
      ? tableRemainingMinor
      : Math.min(subtotalMinor, tableRemainingMinor);

  const { includedVatMinor, includedServiceMinor } = extractIncludedTaxes(effectiveSubtotalMinor);
  const tipMinor = calculateTipMinor(effectiveSubtotalMinor, tipPercent);
  const totalToSettleMinor = effectiveSubtotalMinor + tipMinor;

  return {
    sessionId: session.id,
    tableNumber: session.tableNumber,
    sessionCode: session.sessionCode,
    pairingCode: session.pairingCode,
    serverName: session.serverName,
    serverVerified: session.serverVerified,
    mode,
    selectedSeats: mode === 'BY_SEAT' ? activeSeats : seatBreakdowns.map((b) => b.seat),
    items: lineItems,
    totalItemCount,
    seatBreakdowns,
    subtotalMinor: effectiveSubtotalMinor,
    includedVatMinor,
    includedServiceMinor,
    paidMinor: totalPaidTableMinor,
    outstandingMinor: tableRemainingMinor,
    tipPercent,
    tipMinor,
    totalToSettleMinor,
    isFullyPaid: tableSubtotalMinor > 0 && tableRemainingMinor === 0,
  };
}
