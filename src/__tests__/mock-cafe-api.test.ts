import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { MockCafeApi } from '@/lib/api/mock-cafe-api';
import { PRODUCTS } from '@/lib/mock/data';

describe('MockCafeApi — Normal & Exceptional Journeys', () => {
  let api: MockCafeApi;

  beforeEach(() => {
    window.localStorage.clear();
    api = new MockCafeApi();
  });

  it('handles expired/rotated QR, ended session, and valid QR re-entry cleanly', async () => {
    const expired = await api.scanQrCode('BUNA-T12-OLD');
    expect(expired.status).toBe('INVALID_QR');
    expect(expired.orderingStatus).toBe('CLOSED');

    const ended = await api.scanQrCode('BUNA-T12-CLOSED');
    expect(ended.status).toBe('ENDED');
    expect(ended.orderingStatus).toBe('CLOSED');

    // Ended session must reject new orders
    await expect(
      api.createOrder({
        sessionId: ended.id,
        idempotencyKey: 'ord-ended-1',
        note: '',
        items: [
          {
            productId: 'prod-regular-tea',
            selectedOptions: [],
            seatColors: ['terracotta'],
            quantity: 1,
          },
        ],
      }),
    ).rejects.toThrowError(ApiError);

    // Scanning valid QR establishes fresh ACTIVE session
    const active = await api.scanQrCode('BUNA-T12-LIVE');
    expect(active.status).toBe('ACTIVE');
    expect(active.orderingStatus).toBe('OPEN');
    expect(active.tableNumber).toBe('T12');
  });

  it('enforces bill-requested ordering pause, staff reopen, and staff session close', async () => {
    const session = await api.getCurrentSession();
    const order = await api.createOrder({
      sessionId: session.id,
      idempotencyKey: 'ord-active-1',
      note: 'Hot please',
      items: [
        {
          productId: 'prod-buna-traditional',
          selectedOptions: [
            {
              groupId: 'size',
              groupName: 'Brew Vessel',
              optionId: 'cini-cup',
              optionLabel: 'Cini Cup',
              priceDeltaMinor: 0,
            },
          ],
          seatColors: ['terracotta'],
          quantity: 2,
        },
      ],
    });
    expect(order.totalMinor).toBe(12000);

    // Customer requests bill -> ordering becomes PAUSED
    const paused = await api.requestBill(session.id);
    expect(paused.status).toBe('BILL_REQUESTED');
    expect(paused.orderingStatus).toBe('PAUSED');

    // Attempting to add new order while paused is rejected
    await expect(
      api.createOrder({
        sessionId: paused.id,
        idempotencyKey: 'ord-while-paused',
        note: '',
        items: [
          {
            productId: 'prod-regular-tea',
            selectedOptions: [],
            seatColors: ['sage'],
            quantity: 1,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'ORDERING_PAUSED' });

    // Staff reopens table -> ordering becomes OPEN again
    const reopened = await api.reopenTable(paused.id);
    expect(reopened.status).toBe('ACTIVE');
    expect(reopened.orderingStatus).toBe('OPEN');

    const secondOrder = await api.createOrder({
      sessionId: reopened.id,
      idempotencyKey: 'ord-after-reopen',
      note: '',
      items: [
        {
          productId: 'prod-regular-tea',
          selectedOptions: [],
          seatColors: ['sage'],
          quantity: 1,
        },
      ],
    });
    expect(secondOrder.orderNumber).toBe(2);

    // Staff closes session -> ENDED
    const closed = await api.closeSession(reopened.id);
    expect(closed.status).toBe('ENDED');
    expect(closed.orderingStatus).toBe('CLOSED');
  });

  it('rejects sold-out customizations and enforces order cancellation rules', async () => {
    const session = await api.getCurrentSession();
    const latte = PRODUCTS.find((p) => p.id === 'prod-iced-cafe-latte')!;

    await expect(
      api.createOrder({
        sessionId: session.id,
        idempotencyKey: 'ord-soldout-milk',
        note: '',
        items: [
          {
            productId: latte.id,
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
                optionId: 'oat-milk',
                optionLabel: 'Oat Milk',
                priceDeltaMinor: 2500,
              },
            ],
            seatColors: ['terracotta'],
            quantity: 1,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: 'SOLD_OUT_OPTION' });

    const created = await api.createOrder({
      sessionId: session.id,
      idempotencyKey: 'ord-cancel-test',
      note: '',
      items: [
        {
          productId: 'prod-regular-tea',
          selectedOptions: [],
          seatColors: ['terracotta'],
          quantity: 1,
        },
      ],
    });
    // Eligible to cancel in WAITING
    const cancelled = await api.cancelOrder(created.id);
    expect(cancelled.status).toBe('CANCELLED');

    // Create another and move to PREPARING -> cancellation blocked
    const created2 = await api.createOrder({
      sessionId: session.id,
      idempotencyKey: 'ord-prepare-test',
      note: '',
      items: [
        {
          productId: 'prod-regular-tea',
          selectedOptions: [],
          seatColors: ['terracotta'],
          quantity: 1,
        },
      ],
    });
    await api.simulateAdvanceOrderStatus(created2.id, 'PREPARING');
    await expect(api.cancelOrder(created2.id)).rejects.toMatchObject({
      code: 'ORDER_NOT_CANCELLABLE',
    });
  });

  it('handles failed payments, retries without duplicates, and unavailable online gateway with counter fallback', async () => {
    const session = await api.getCurrentSession();
    await api.createOrder({
      sessionId: session.id,
      idempotencyKey: 'ord-pay-1',
      note: '',
      items: [
        {
          productId: 'prod-macchiato',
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
          quantity: 2,
        },
      ],
    });

    // 1. Failed online payment leaves bill unpaid
    const failed = await api.initiatePayment({
      sessionId: session.id,
      idempotencyKey: 'pay-attempt-fail',
      mode: 'ALL_TABLE',
      selectedSeatColors: ['terracotta'],
      method: 'TELEBIRR',
      channel: 'ONLINE',
      tipPercent: 10,
      simulateOutcome: 'GATEWAY_TIMEOUT',
    });
    expect(failed.status).toBe('FAILED');
    expect(failed.isDefinitiveFailure).toBe(true);

    const billAfterFail = await api.getBillSummary({
      sessionId: session.id,
      mode: 'ALL_TABLE',
      selectedSeats: [],
      tipPercent: 10,
    });
    expect(billAfterFail.outstandingMinor).toBe(17000);
    expect(billAfterFail.isFullyPaid).toBe(false);

    // 2. Gateway becomes unavailable -> online blocked, counter accepted
    await api.simulateSetPaymentAvailability('TEMPORARILY_UNAVAILABLE');
    await expect(
      api.initiatePayment({
        sessionId: session.id,
        idempotencyKey: 'pay-attempt-unavail',
        mode: 'ALL_TABLE',
        selectedSeatColors: ['terracotta'],
        method: 'TELEBIRR',
        channel: 'ONLINE',
        tipPercent: 10,
      }),
    ).rejects.toMatchObject({ code: 'PAYMENT_UNAVAILABLE' });

    // Counter payment settles cleanly
    const counterPay = await api.initiatePayment({
      sessionId: session.id,
      idempotencyKey: 'pay-attempt-counter',
      mode: 'ALL_TABLE',
      selectedSeatColors: ['terracotta'],
      method: 'CASH',
      channel: 'COUNTER',
      tipPercent: 10,
    });
    expect(counterPay.status).toBe('SUCCESSFUL');

    // Duplicate retry with same idempotencyKey returns existing attempt instead of double-charging
    const duplicateCheck = await api.initiatePayment({
      sessionId: session.id,
      idempotencyKey: 'pay-attempt-counter',
      mode: 'ALL_TABLE',
      selectedSeatColors: ['terracotta'],
      method: 'CASH',
      channel: 'COUNTER',
      tipPercent: 10,
    });
    expect(duplicateCheck.id).toBe(counterPay.id);

    const billAfterPaid = await api.getBillSummary({
      sessionId: session.id,
      mode: 'ALL_TABLE',
      selectedSeats: [],
      tipPercent: 0,
    });
    expect(billAfterPaid.outstandingMinor).toBe(0);
    expect(billAfterPaid.isFullyPaid).toBe(true);
  });
});
