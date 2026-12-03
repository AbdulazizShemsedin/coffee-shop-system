import { describe, expect, it } from 'vitest';
import {
  buildCartItem,
  calculateBillSummary,
  calculateCartTotals,
  calculateTipMinor,
  extractIncludedTaxes,
  splitAmountAcrossSeats,
} from '@/features/billing/calculator';
import { INITIAL_ACTIVE_SESSION, PRODUCTS } from '@/lib/mock/data';
import { Order, PaymentAttempt } from '@/types/domain';

describe('BillingCalculator', () => {
  const latte = PRODUCTS.find((p) => p.id === 'prod-iced-cafe-latte')!;
  const cappuccino = PRODUCTS.find((p) => p.id === 'prod-cappuccino')!;

  it('computes cart item unit and line totals accurately with options and quantity', () => {
    const item = buildCartItem(
      'ci-1',
      latte,
      [
        {
          groupId: 'size',
          groupName: 'Size',
          optionId: 'regular',
          optionLabel: 'Regular',
          priceDeltaMinor: 2000,
        },
        {
          groupId: 'milk',
          groupName: 'Milk Choice',
          optionId: 'almond-milk',
          optionLabel: 'Almond Milk',
          priceDeltaMinor: 2500,
        },
      ],
      ['terracotta'],
      2,
    );

    // 300 + 20 + 25 = 345 ETB per cup => 690 ETB for 2
    expect(item.unitTotalMinor).toBe(34500);
    expect(item.lineTotalMinor).toBe(69000);

    const totals = calculateCartTotals([item]);
    expect(totals.itemCount).toBe(2);
    expect(totals.subtotalMinor).toBe(69000);
    expect(totals.totalMinor).toBe(69000);
  });

  it('produces distinct configKeys when options or seat colors differ', () => {
    const itemA = buildCartItem('ci-a', cappuccino, [], ['terracotta'], 1);
    const itemB = buildCartItem('ci-b', cappuccino, [], ['sage'], 1);
    const itemC = buildCartItem('ci-c', cappuccino, [], ['terracotta'], 1);

    expect(itemA.configKey).not.toBe(itemB.configKey);
    expect(itemA.configKey).toBe(itemC.configKey);
  });

  it('splits shared seat amounts cleanly without losing minor units', () => {
    const shares = splitAmountAcrossSeats(14501, ['rose', 'slate']);
    expect(shares.rose + shares.slate).toBe(14501);
    expect(shares.rose).toBe(7251);
    expect(shares.slate).toBe(7250);
  });

  it('calculates All Table Total, Pay by Color Seat, tips, and remaining balance without double-counting VAT', () => {
    const order: Order = {
      id: 'ord-1',
      orderNumber: 1,
      sessionId: INITIAL_ACTIVE_SESSION.id,
      tableNumber: 'T12',
      pairingCode: 'A3F9',
      status: 'SERVED',
      staffVerified: true,
      note: '',
      subtotalMinor: 60500,
      totalMinor: 60500,
      createdAt: '2026-12-02T13:00:00Z',
      updatedAt: '2026-12-02T13:05:00Z',
      items: [
        {
          id: 'oi-1',
          productId: cappuccino.id,
          productName: 'Cappuccino',
          productImage: cappuccino.imagePath,
          summaryText: 'Regular • Whole Milk',
          selectedOptions: [],
          seatColors: ['terracotta'],
          quantity: 1,
          unitTotalMinor: 29000,
          lineTotalMinor: 29000,
        },
        {
          id: 'oi-2',
          productId: latte.id,
          productName: 'Iced Cafe Latte',
          productImage: latte.imagePath,
          summaryText: 'Regular • Almond Milk',
          selectedOptions: [],
          seatColors: ['sage'],
          quantity: 1,
          unitTotalMinor: 16500,
          lineTotalMinor: 16500,
        },
        {
          id: 'oi-3',
          productId: 'prod-buna-traditional',
          productName: 'Buna Traditional',
          productImage: '/images/products/buna-traditional.png',
          summaryText: 'Clay Jebena Pot',
          selectedOptions: [],
          seatColors: ['rose', 'slate'],
          quantity: 1,
          unitTotalMinor: 15000,
          lineTotalMinor: 15000,
        },
      ],
    };

    const fullBill = calculateBillSummary({
      session: INITIAL_ACTIVE_SESSION,
      orders: [order],
      payments: [],
      mode: 'ALL_TABLE',
      selectedSeats: [],
      tipPercent: 15,
    });

    expect(fullBill.subtotalMinor).toBe(60500);
    expect(fullBill.tipMinor).toBe(calculateTipMinor(60500, 15)); // 9075
    expect(fullBill.totalToSettleMinor).toBe(69575);

    const taxes = extractIncludedTaxes(60500);
    expect(taxes.includedVatMinor + taxes.includedServiceMinor).toBeGreaterThan(0);
    // Included taxes are never added on top of subtotalMinor
    expect(fullBill.totalToSettleMinor).toBe(fullBill.subtotalMinor + fullBill.tipMinor);

    // Pay by Color Seat for Sage only (165.00 ETB)
    const sageBill = calculateBillSummary({
      session: INITIAL_ACTIVE_SESSION,
      orders: [order],
      payments: [],
      mode: 'BY_SEAT',
      selectedSeats: ['sage'],
      tipPercent: 10,
    });
    expect(sageBill.subtotalMinor).toBe(16500);
    expect(sageBill.tipMinor).toBe(1650);
    expect(sageBill.totalToSettleMinor).toBe(18150);

    // After Sage pays, remaining table balance should drop to 440.00 ETB
    const paidSage: PaymentAttempt = {
      id: 'pay-1',
      idempotencyKey: 'key-1',
      sessionId: INITIAL_ACTIVE_SESSION.id,
      mode: 'BY_SEAT',
      selectedSeatColors: ['sage'],
      method: 'TELEBIRR',
      channel: 'ONLINE',
      tipPercent: 10,
      subtotalMinor: 16500,
      tipMinor: 1650,
      totalMinor: 18150,
      status: 'SUCCESSFUL',
      isDefinitiveFailure: false,
      referenceCode: 'SIM-123',
      createdAt: '2026-12-02T13:15:00Z',
    };

    const remainingBill = calculateBillSummary({
      session: INITIAL_ACTIVE_SESSION,
      orders: [order],
      payments: [paidSage],
      mode: 'ALL_TABLE',
      selectedSeats: [],
      tipPercent: 0,
    });
    expect(remainingBill.outstandingMinor).toBe(44000);
    expect(remainingBill.isFullyPaid).toBe(false);
  });
});
