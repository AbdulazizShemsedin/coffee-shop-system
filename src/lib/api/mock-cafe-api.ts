import {
  calculateBillSummary,
  calculateLineTotalMinor,
  calculateTipMinor,
  calculateUnitPriceMinor,
} from '@/features/billing/calculator';
import {
  EDITORIAL_ARTICLES,
  ENDED_QR_TOKENS,
  EXPIRED_QR_TOKENS,
  INITIAL_ACTIVE_SESSION,
  MENU_CATEGORIES,
  PRODUCTS,
  VALID_QR_TOKENS,
} from '@/lib/mock/data';
import {
  CreateOrderRequestSchema,
  CreatePaymentRequestSchema,
  ScanQrRequestSchema,
  StaffAssistanceRequestSchema,
} from '@/lib/validation/schemas';
import {
  BillingMode,
  BillSummary,
  EditorialArticle,
  Order,
  OrderItemRecord,
  OrderStatus,
  PaymentAttempt,
  PaymentGatewayAvailability,
  Product,
  SeatColor,
  StaffRequest,
  StaffRequestType,
  TableSession,
  TableSessionStatus,
  TipPercent,
} from '@/types/domain';
import {
  ApiError,
  CafeApiClient,
  CreateOrderInput,
  CreatePaymentInput,
  MenuCatalogResponse,
} from './client';

const STORAGE_KEY = 'buna-house-mock-db-v1';

interface MockDatabase {
  session: TableSession;
  orders: Order[];
  staffRequests: StaffRequest[];
  paymentAttempts: PaymentAttempt[];
  paymentAvailability: PaymentGatewayAvailability;
  nextOrderNumber: number;
}

function createInitialDb(): MockDatabase {
  return {
    session: { ...INITIAL_ACTIVE_SESSION },
    orders: [],
    staffRequests: [],
    paymentAttempts: [],
    paymentAvailability: 'AVAILABLE',
    nextOrderNumber: 1,
  };
}

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function loadDb(): MockDatabase {
  if (!canUseStorage()) {
    return createInitialDb();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDb();
    const parsed = JSON.parse(raw) as Partial<MockDatabase>;
    if (!parsed.session || !Array.isArray(parsed.orders)) {
      return createInitialDb();
    }
    return {
      session: parsed.session,
      orders: parsed.orders,
      staffRequests: Array.isArray(parsed.staffRequests) ? parsed.staffRequests : [],
      paymentAttempts: Array.isArray(parsed.paymentAttempts) ? parsed.paymentAttempts : [],
      paymentAvailability: parsed.paymentAvailability ?? 'AVAILABLE',
      nextOrderNumber: parsed.nextOrderNumber ?? parsed.orders.length + 1,
    };
  } catch {
    return createInitialDb();
  }
}

function saveDb(db: MockDatabase): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues in restricted browsers
  }
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export class MockCafeApi implements CafeApiClient {
  private db: MockDatabase;

  constructor(initialDb?: MockDatabase) {
    this.db = initialDb ?? loadDb();
  }

  private syncAndPersist(): void {
    saveDb(this.db);
  }

  private assertSessionReadable(): TableSession {
    this.db = loadDb();
    return { ...this.db.session };
  }

  async getCurrentSession(): Promise<TableSession> {
    return this.assertSessionReadable();
  }

  async scanQrCode(qrToken: string): Promise<TableSession> {
    const parsed = ScanQrRequestSchema.safeParse({ qrToken });
    if (!parsed.success) {
      throw new ApiError({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid QR code format.',
      });
    }

    const token = parsed.data.qrToken.trim().toUpperCase();
    this.db = loadDb();

    if (ENDED_QR_TOKENS.has(token)) {
      this.db.session = {
        ...this.db.session,
        status: 'ENDED',
        orderingStatus: 'CLOSED',
        qrToken: token,
      };
      this.syncAndPersist();
      return { ...this.db.session };
    }

    if (EXPIRED_QR_TOKENS.has(token) || !(token in VALID_QR_TOKENS)) {
      this.db.session = {
        ...this.db.session,
        status: 'INVALID_QR',
        orderingStatus: 'CLOSED',
        qrToken: token,
      };
      this.syncAndPersist();
      return { ...this.db.session };
    }

    const meta = VALID_QR_TOKENS[token]!;
    const isSameTokenAndActive =
      this.db.session.qrToken === token &&
      (this.db.session.status === 'ACTIVE' || this.db.session.status === 'BILL_REQUESTED');

    if (isSameTokenAndActive) {
      return { ...this.db.session };
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 6 * 60 * 60 * 1000);
    const newSession: TableSession = {
      id: `sess-${meta.tableNumber.toLowerCase()}-${Date.now().toString(36)}`,
      sessionCode: `#BH-${Math.floor(1000 + Math.random() * 8999)}`,
      tableNumber: meta.tableNumber,
      branchName: meta.branchName,
      status: 'ACTIVE',
      orderingStatus: 'OPEN',
      pairingCode: meta.pairingCode,
      serverName: meta.serverName,
      serverVerified: true,
      qrToken: token,
      startedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    this.db.session = newSession;
    this.db.orders = [];
    this.db.staffRequests = [];
    this.db.paymentAttempts = [];
    this.db.nextOrderNumber = 1;
    this.syncAndPersist();
    return { ...newSession };
  }

  async requestBill(sessionId: string): Promise<TableSession> {
    this.db = loadDb();
    if (this.db.session.id !== sessionId) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Table session not found.' });
    }
    if (
      this.db.session.status === 'ENDED' ||
      this.db.session.status === 'EXPIRED' ||
      this.db.session.status === 'INVALID_QR'
    ) {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'This table session is no longer active.',
      });
    }

    this.db.session = {
      ...this.db.session,
      status: 'BILL_REQUESTED',
      orderingStatus: 'PAUSED',
    };
    this.db.staffRequests.unshift({
      id: generateId('REQ'),
      sessionId,
      tableNumber: this.db.session.tableNumber,
      type: 'BILL',
      message: 'Customer requested the table bill.',
      status: 'ACKNOWLEDGED',
      createdAt: new Date().toISOString(),
    });
    this.syncAndPersist();
    return { ...this.db.session };
  }

  async reopenTable(sessionId: string): Promise<TableSession> {
    this.db = loadDb();
    if (this.db.session.id !== sessionId) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Table session not found.' });
    }
    if (this.db.session.status !== 'BILL_REQUESTED') {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'Only a bill-requested table can be reopened by staff.',
      });
    }
    this.db.session = {
      ...this.db.session,
      status: 'ACTIVE',
      orderingStatus: 'OPEN',
    };
    this.syncAndPersist();
    return { ...this.db.session };
  }

  async closeSession(sessionId: string): Promise<TableSession> {
    this.db = loadDb();
    if (this.db.session.id !== sessionId) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Table session not found.' });
    }
    this.db.session = {
      ...this.db.session,
      status: 'ENDED',
      orderingStatus: 'CLOSED',
    };
    this.syncAndPersist();
    return { ...this.db.session };
  }

  async getMenu(): Promise<MenuCatalogResponse> {
    return {
      categories: [...MENU_CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder),
      products: PRODUCTS.map((p) => ({ ...p })),
    };
  }

  async getProductBySlug(slug: string): Promise<Product> {
    const product = PRODUCTS.find((p) => p.slug === slug);
    if (!product) {
      throw new ApiError({
        code: 'NOT_FOUND',
        message: `Menu item "${slug}" was not found.`,
      });
    }
    return { ...product };
  }

  async getOrders(sessionId: string): Promise<Order[]> {
    this.db = loadDb();
    return this.db.orders
      .filter((o) => o.sessionId === sessionId)
      .map((o) => ({ ...o }));
  }

  async getOrderById(orderId: string): Promise<Order> {
    this.db = loadDb();
    const order = this.db.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Order could not be found.' });
    }
    return { ...order };
  }

  async createOrder(input: CreateOrderInput): Promise<Order> {
    const parsed = CreateOrderRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new ApiError({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid order submission.',
      });
    }

    this.db = loadDb();

    if (this.db.session.id !== parsed.data.sessionId) {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'Your table session could not be verified.',
      });
    }

    if (this.db.session.status === 'BILL_REQUESTED' || this.db.session.orderingStatus === 'PAUSED') {
      throw new ApiError({
        code: 'ORDERING_PAUSED',
        message:
          'Ordering is paused because your table requested the bill. Ask staff to reopen your table.',
      });
    }

    if (this.db.session.status !== 'ACTIVE' || this.db.session.orderingStatus !== 'OPEN') {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'This table session is no longer open for ordering.',
      });
    }

    // Idempotency check
    const existing = this.db.orders.find(
      (o) => o.id === `ord-${parsed.data.idempotencyKey}`,
    );
    if (existing) {
      return { ...existing };
    }

    const orderItems: OrderItemRecord[] = [];
    for (const reqItem of parsed.data.items) {
      const product = PRODUCTS.find((p) => p.id === reqItem.productId);
      if (!product) {
        throw new ApiError({
          code: 'NOT_FOUND',
          message: 'One of the selected menu items no longer exists.',
        });
      }
      if (product.isSoldOut) {
        throw new ApiError({
          code: 'SOLD_OUT_OPTION',
          message: `${product.name} is currently sold out.`,
        });
      }

      // Validate required groups & sold-out options
      for (const group of product.customizationGroups) {
        const chosen = reqItem.selectedOptions.filter((o) => o.groupId === group.id);
        if (group.required && chosen.length === 0) {
          throw new ApiError({
            code: 'VALIDATION_ERROR',
            message: `Please select a ${group.name} option for ${product.name}.`,
          });
        }
        for (const ch of chosen) {
          const def = group.options.find((opt) => opt.id === ch.optionId);
          if (!def) {
            throw new ApiError({
              code: 'VALIDATION_ERROR',
              message: `Unknown option "${ch.optionLabel}" for ${product.name}.`,
            });
          }
          if (def.isSoldOut) {
            throw new ApiError({
              code: 'SOLD_OUT_OPTION',
              message: `${def.label} is sold out for ${product.name}.`,
            });
          }
        }
      }

      const unitTotalMinor = calculateUnitPriceMinor(
        product.basePriceMinor,
        reqItem.selectedOptions,
      );
      const lineTotalMinor = calculateLineTotalMinor(unitTotalMinor, reqItem.quantity);
      const summaryText =
        reqItem.selectedOptions.map((o) => o.optionLabel).join(' • ') ||
        product.servingBadge;

      orderItems.push({
        id: generateId('OI'),
        productId: product.id,
        productName: product.name,
        productImage: product.imagePath,
        summaryText,
        selectedOptions: reqItem.selectedOptions,
        seatColors: reqItem.seatColors,
        quantity: reqItem.quantity,
        unitTotalMinor,
        lineTotalMinor,
      });
    }

    const subtotalMinor = orderItems.reduce((sum, i) => sum + i.lineTotalMinor, 0);
    const now = new Date().toISOString();
    const order: Order = {
      id: `ord-${parsed.data.idempotencyKey}`,
      orderNumber: this.db.nextOrderNumber,
      sessionId: this.db.session.id,
      tableNumber: this.db.session.tableNumber,
      pairingCode: this.db.session.pairingCode,
      status: 'WAITING',
      staffVerified: false,
      items: orderItems,
      note: parsed.data.note.trim(),
      subtotalMinor,
      totalMinor: subtotalMinor,
      createdAt: now,
      updatedAt: now,
    };

    this.db.nextOrderNumber += 1;
    this.db.orders.unshift(order);
    this.syncAndPersist();
    return { ...order };
  }

  async cancelOrder(orderId: string): Promise<Order> {
    this.db = loadDb();
    const index = this.db.orders.findIndex((o) => o.id === orderId);
    if (index === -1) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Order not found.' });
    }
    const order = this.db.orders[index]!;
    if (order.status !== 'WAITING' && order.status !== 'PLACED') {
      throw new ApiError({
        code: 'ORDER_NOT_CANCELLABLE',
        message:
          order.status === 'CANCELLED'
            ? 'This order has already been cancelled.'
            : `Order #${order.orderNumber} is already ${order.status.toLowerCase()} and can no longer be cancelled.`,
      });
    }

    const updated: Order = {
      ...order,
      status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    };
    this.db.orders[index] = updated;
    this.syncAndPersist();
    return { ...updated };
  }

  async getStaffRequests(sessionId: string): Promise<StaffRequest[]> {
    this.db = loadDb();
    return this.db.staffRequests
      .filter((r) => r.sessionId === sessionId)
      .map((r) => ({ ...r }));
  }

  async requestStaffAssistance(input: {
    sessionId: string;
    type: StaffRequestType;
    message: string;
  }): Promise<StaffRequest> {
    const parsed = StaffAssistanceRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new ApiError({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid staff request.',
      });
    }

    this.db = loadDb();
    if (
      this.db.session.id !== parsed.data.sessionId ||
      this.db.session.status === 'ENDED' ||
      this.db.session.status === 'EXPIRED' ||
      this.db.session.status === 'INVALID_QR'
    ) {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'Cannot request staff on an inactive table session.',
      });
    }

    const req: StaffRequest = {
      id: generateId('REQ'),
      sessionId: this.db.session.id,
      tableNumber: this.db.session.tableNumber,
      type: parsed.data.type,
      message: parsed.data.message,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    this.db.staffRequests.unshift(req);
    this.syncAndPersist();
    return { ...req };
  }

  async getBillSummary(params: {
    sessionId: string;
    mode: BillingMode;
    selectedSeats: SeatColor[];
    tipPercent: TipPercent;
  }): Promise<BillSummary> {
    this.db = loadDb();
    const sessionOrders = this.db.orders.filter((o) => o.sessionId === params.sessionId);
    return calculateBillSummary({
      session: this.db.session,
      orders: sessionOrders,
      payments: this.db.paymentAttempts,
      mode: params.mode,
      selectedSeats: params.selectedSeats,
      tipPercent: params.tipPercent,
    });
  }

  async getPaymentAvailability(): Promise<PaymentGatewayAvailability> {
    this.db = loadDb();
    return this.db.paymentAvailability;
  }

  async getPaymentAttempts(sessionId: string): Promise<PaymentAttempt[]> {
    this.db = loadDb();
    return this.db.paymentAttempts
      .filter((p) => p.sessionId === sessionId)
      .map((p) => ({ ...p }));
  }

  async initiatePayment(input: CreatePaymentInput): Promise<PaymentAttempt> {
    const parsed = CreatePaymentRequestSchema.safeParse(input);
    if (!parsed.success) {
      throw new ApiError({
        code: 'VALIDATION_ERROR',
        message: parsed.error.issues[0]?.message ?? 'Invalid payment request.',
      });
    }

    this.db = loadDb();

    if (
      this.db.session.id !== parsed.data.sessionId ||
      this.db.session.status === 'ENDED' ||
      this.db.session.status === 'EXPIRED' ||
      this.db.session.status === 'INVALID_QR'
    ) {
      throw new ApiError({
        code: 'SESSION_INACTIVE',
        message: 'Cannot settle payment on an ended or expired table session.',
      });
    }

    // Prevent duplicate successful payment for the same idempotency key
    const existing = this.db.paymentAttempts.find(
      (p) => p.idempotencyKey === parsed.data.idempotencyKey,
    );
    if (existing && existing.status === 'SUCCESSFUL') {
      return { ...existing };
    }

    const sessionOrders = this.db.orders.filter(
      (o) => o.sessionId === this.db.session.id,
    );
    const bill = calculateBillSummary({
      session: this.db.session,
      orders: sessionOrders,
      payments: this.db.paymentAttempts,
      mode: parsed.data.mode,
      selectedSeats: parsed.data.selectedSeatColors,
      tipPercent: parsed.data.tipPercent,
    });

    if (bill.subtotalMinor <= 0) {
      throw new ApiError({
        code: 'VALIDATION_ERROR',
        message: 'There is no remaining balance due for this selection.',
      });
    }

    // Check online payment availability before initiating digital transaction
    if (
      parsed.data.channel === 'ONLINE' &&
      (this.db.paymentAvailability === 'TEMPORARILY_UNAVAILABLE' ||
        parsed.data.simulateOutcome === 'UNAVAILABLE')
    ) {
      throw new ApiError({
        code: 'PAYMENT_UNAVAILABLE',
        message:
          "Online payment isn't available right now. Please try again shortly or pay directly at the counter with staff.",
      });
    }

    const tipMinor = calculateTipMinor(bill.subtotalMinor, parsed.data.tipPercent);
    const totalMinor = bill.subtotalMinor + tipMinor;
    const now = new Date().toISOString();
    const referenceCode = `SIM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const outcome = parsed.data.simulateOutcome ?? 'SUCCESS';

    let attempt: PaymentAttempt;
    if (parsed.data.channel === 'COUNTER') {
      attempt = {
        id: generateId('PAY'),
        idempotencyKey: parsed.data.idempotencyKey,
        sessionId: this.db.session.id,
        mode: parsed.data.mode,
        selectedSeatColors: parsed.data.selectedSeatColors,
        method: parsed.data.method,
        channel: 'COUNTER',
        tipPercent: parsed.data.tipPercent,
        subtotalMinor: bill.subtotalMinor,
        tipMinor,
        totalMinor,
        status: outcome === 'PENDING' ? 'PENDING_VERIFICATION' : 'SUCCESSFUL',
        isDefinitiveFailure: false,
        referenceCode,
        createdAt: now,
      };
    } else if (outcome === 'GATEWAY_TIMEOUT' || outcome === 'DECLINED') {
      attempt = {
        id: generateId('PAY'),
        idempotencyKey: parsed.data.idempotencyKey,
        sessionId: this.db.session.id,
        mode: parsed.data.mode,
        selectedSeatColors: parsed.data.selectedSeatColors,
        method: parsed.data.method,
        channel: 'ONLINE',
        tipPercent: parsed.data.tipPercent,
        subtotalMinor: bill.subtotalMinor,
        tipMinor,
        totalMinor,
        status: 'FAILED',
        failureReason:
          outcome === 'GATEWAY_TIMEOUT'
            ? 'Digital gateway timed out'
            : 'Payment declined by provider',
        isDefinitiveFailure: true,
        referenceCode,
        createdAt: now,
      };
    } else if (outcome === 'PENDING') {
      attempt = {
        id: generateId('PAY'),
        idempotencyKey: parsed.data.idempotencyKey,
        sessionId: this.db.session.id,
        mode: parsed.data.mode,
        selectedSeatColors: parsed.data.selectedSeatColors,
        method: parsed.data.method,
        channel: 'ONLINE',
        tipPercent: parsed.data.tipPercent,
        subtotalMinor: bill.subtotalMinor,
        tipMinor,
        totalMinor,
        status: 'PENDING_VERIFICATION',
        failureReason: 'Awaiting provider confirmation',
        isDefinitiveFailure: false,
        referenceCode,
        createdAt: now,
      };
    } else {
      attempt = {
        id: generateId('PAY'),
        idempotencyKey: parsed.data.idempotencyKey,
        sessionId: this.db.session.id,
        mode: parsed.data.mode,
        selectedSeatColors: parsed.data.selectedSeatColors,
        method: parsed.data.method,
        channel: 'ONLINE',
        tipPercent: parsed.data.tipPercent,
        subtotalMinor: bill.subtotalMinor,
        tipMinor,
        totalMinor,
        status: 'SUCCESSFUL',
        isDefinitiveFailure: false,
        referenceCode,
        createdAt: now,
      };
    }

    this.db.paymentAttempts.unshift(attempt);
    this.syncAndPersist();
    return { ...attempt };
  }

  async getEditorialArticles(): Promise<EditorialArticle[]> {
    return EDITORIAL_ARTICLES.map((a) => ({ ...a }));
  }

  async simulateSetSessionStatus(status: TableSessionStatus): Promise<TableSession> {
    this.db = loadDb();
    const orderingStatus =
      status === 'ACTIVE'
        ? 'OPEN'
        : status === 'BILL_REQUESTED'
          ? 'PAUSED'
          : 'CLOSED';
    this.db.session = {
      ...this.db.session,
      status,
      orderingStatus,
    };
    this.syncAndPersist();
    return { ...this.db.session };
  }

  async simulateAdvanceOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
  ): Promise<Order> {
    this.db = loadDb();
    const idx = this.db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Order not found.' });
    }
    const existing = this.db.orders[idx]!;
    const updated: Order = {
      ...existing,
      status: nextStatus,
      staffVerified: nextStatus !== 'WAITING' ? true : existing.staffVerified,
      updatedAt: new Date().toISOString(),
    };
    this.db.orders[idx] = updated;
    this.syncAndPersist();
    return { ...updated };
  }

  async simulateVerifyOrder(orderId: string): Promise<Order> {
    this.db = loadDb();
    const idx = this.db.orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      throw new ApiError({ code: 'NOT_FOUND', message: 'Order not found.' });
    }
    const existing = this.db.orders[idx]!;
    const updated: Order = {
      ...existing,
      staffVerified: true,
      status: existing.status === 'WAITING' ? 'PLACED' : existing.status,
      updatedAt: new Date().toISOString(),
    };
    this.db.orders[idx] = updated;
    this.syncAndPersist();
    return { ...updated };
  }

  async simulateSetPaymentAvailability(
    availability: PaymentGatewayAvailability,
  ): Promise<PaymentGatewayAvailability> {
    this.db = loadDb();
    this.db.paymentAvailability = availability;
    this.syncAndPersist();
    return availability;
  }

  async simulateResetDemo(): Promise<TableSession> {
    this.db = createInitialDb();
    this.syncAndPersist();
    return { ...this.db.session };
  }
}
