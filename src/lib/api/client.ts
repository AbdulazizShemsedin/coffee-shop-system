import {
  ApiErrorPayload,
  BillingMode,
  BillSummary,
  EditorialArticle,
  MenuCategory,
  Order,
  OrderStatus,
  PaymentAttempt,
  PaymentChannel,
  PaymentGatewayAvailability,
  PaymentMethod,
  Product,
  SeatColor,
  SelectedOptionItem,
  StaffRequest,
  StaffRequestType,
  TableSession,
  TableSessionStatus,
  TipPercent,
} from '@/types/domain';

export class ApiError extends Error {
  public readonly code: ApiErrorPayload['code'];
  public readonly details?: Record<string, unknown>;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.code = payload.code;
    this.details = payload.details;
  }
}

export interface CreateOrderInput {
  sessionId: string;
  idempotencyKey: string;
  note: string;
  items: Array<{
    productId: string;
    selectedOptions: SelectedOptionItem[];
    seatColors: SeatColor[];
    quantity: number;
  }>;
}

export interface CreatePaymentInput {
  sessionId: string;
  idempotencyKey: string;
  mode: BillingMode;
  selectedSeatColors: SeatColor[];
  method: PaymentMethod;
  channel: PaymentChannel;
  tipPercent: TipPercent;
  simulateOutcome?: 'SUCCESS' | 'GATEWAY_TIMEOUT' | 'DECLINED' | 'UNAVAILABLE' | 'PENDING';
}

export interface MenuCatalogResponse {
  categories: MenuCategory[];
  products: Product[];
}

export interface CafeApiClient {
  // Sessions
  getCurrentSession(): Promise<TableSession>;
  scanQrCode(qrToken: string): Promise<TableSession>;
  requestBill(sessionId: string): Promise<TableSession>;
  reopenTable(sessionId: string): Promise<TableSession>;
  closeSession(sessionId: string): Promise<TableSession>;

  // Menu
  getMenu(): Promise<MenuCatalogResponse>;
  getProductBySlug(slug: string): Promise<Product>;

  // Orders
  getOrders(sessionId: string): Promise<Order[]>;
  getOrderById(orderId: string): Promise<Order>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  cancelOrder(orderId: string): Promise<Order>;

  // Staff Assistance
  getStaffRequests(sessionId: string): Promise<StaffRequest[]>;
  requestStaffAssistance(input: {
    sessionId: string;
    type: StaffRequestType;
    message: string;
  }): Promise<StaffRequest>;

  // Billing & Payments
  getBillSummary(params: {
    sessionId: string;
    mode: BillingMode;
    selectedSeats: SeatColor[];
    tipPercent: TipPercent;
  }): Promise<BillSummary>;
  getPaymentAvailability(): Promise<PaymentGatewayAvailability>;
  getPaymentAttempts(sessionId: string): Promise<PaymentAttempt[]>;
  initiatePayment(input: CreatePaymentInput): Promise<PaymentAttempt>;

  // Editorial Content
  getEditorialArticles(): Promise<EditorialArticle[]>;

  // Mock / Simulation Controls (no-ops or admin endpoints in production HTTP)
  simulateSetSessionStatus?(status: TableSessionStatus): Promise<TableSession>;
  simulateAdvanceOrderStatus?(orderId: string, nextStatus: OrderStatus): Promise<Order>;
  simulateVerifyOrder?(orderId: string): Promise<Order>;
  simulateSetPaymentAvailability?(
    availability: PaymentGatewayAvailability,
  ): Promise<PaymentGatewayAvailability>;
  simulateResetDemo?(): Promise<TableSession>;
}
