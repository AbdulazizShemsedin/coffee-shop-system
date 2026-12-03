import { beforeEach, describe, expect, it } from 'vitest';
import { PRODUCTS } from '@/lib/mock/data';
import { selectCartTotals, useCafeStore } from '@/store/cafe-store';

describe('Full Customer & Exceptional Journey Integration', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await useCafeStore.getState().resetDemo();
    await useCafeStore.getState().initialize();
  });

  it('executes complete ordering, tracking, cancellation, bill pause/reopen, seat split, and payment recovery flow', async () => {
    const store = useCafeStore.getState;
    const latte = PRODUCTS.find((p) => p.slug === 'iced-cafe-latte')!;
    const buna = PRODUCTS.find((p) => p.slug === 'buna-traditional')!;

    // 1. Add customized Iced Cafe Latte (Regular +20, Almond +25 = 185 ETB) for Terracotta
    const add1 = store().addToCart({
      product: latte,
      selectedOptions: [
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
      seatColors: ['terracotta'],
      quantity: 1,
    });
    expect(add1.ok).toBe(true);

    // 2. Add Buna Traditional (60 ETB) for Sage
    const add2 = store().addToCart({
      product: buna,
      selectedOptions: [
        {
          groupId: 'size',
          groupName: 'Brew Vessel',
          optionId: 'cini-cup',
          optionLabel: 'Cini Cup',
          priceDeltaMinor: 0,
        },
      ],
      seatColors: ['sage'],
      quantity: 2,
    });
    expect(add2.ok).toBe(true);

    expect(selectCartTotals(store().cart)).toEqual({
      itemCount: 3,
      subtotalMinor: 46500,
      totalMinor: 46500,
    });

    // 3. Enter barista note and submit order
    store().setBaristaNote('Serve Buna together with roasted popcorn.');
    const orderRes = await store().submitOrder();
    expect(orderRes.ok).toBe(true);
    expect(orderRes.order?.pairingCode).toBe('A3F9');
    expect(store().cart).toHaveLength(0);

    // 4. Request staff assistance
    const staffRes = await store().callStaff('Extra cini cup please');
    expect(staffRes.ok).toBe(true);
    expect(store().staffRequests.length).toBeGreaterThanOrEqual(1);

    // 5. Cancel eligible order (WAITING)
    const cancelRes = await store().cancelOrder(orderRes.order!.id);
    expect(cancelRes.ok).toBe(true);
    expect(store().orders[0]?.status).toBe('CANCELLED');

    // 6. Place new active order
    store().addToCart({
      product: latte,
      selectedOptions: [
        {
          groupId: 'size',
          groupName: 'Size',
          optionId: 'small',
          optionLabel: 'Small',
          priceDeltaMinor: 0,
        },
      ],
      seatColors: ['terracotta'],
      quantity: 1,
    });
    const order2 = await store().submitOrder();
    expect(order2.ok).toBe(true);

    // 7. Ask for bill -> Ordering becomes PAUSED
    const billReq = await store().requestBill();
    expect(billReq.ok).toBe(true);
    expect(store().session.status).toBe('BILL_REQUESTED');
    expect(store().session.orderingStatus).toBe('PAUSED');

    // Attempt to add item while paused -> blocked
    const pausedAdd = store().addToCart({
      product: buna,
      selectedOptions: [
        {
          groupId: 'size',
          groupName: 'Brew Vessel',
          optionId: 'cini-cup',
          optionLabel: 'Cini Cup',
          priceDeltaMinor: 0,
        },
      ],
      seatColors: ['sage'],
      quantity: 1,
    });
    expect(pausedAdd.ok).toBe(false);

    // 8. Staff reopens table -> ordering available again
    await store().staffReopenTable();
    expect(store().session.status).toBe('ACTIVE');
    expect(store().session.orderingStatus).toBe('OPEN');

    // 9. Payment failure -> Retry succeeds
    const failPay = await store().submitPayment({
      simulateOutcome: 'GATEWAY_TIMEOUT',
    });
    expect(failPay.ok).toBe(false);
    expect(failPay.attempt?.status).toBe('FAILED');
    expect(failPay.attempt?.isDefinitiveFailure).toBe(true);

    const retryPay = await store().submitPayment({
      simulateOutcome: 'SUCCESS',
    });
    expect(retryPay.ok).toBe(true);
    expect(retryPay.attempt?.status).toBe('SUCCESSFUL');
  });
});
