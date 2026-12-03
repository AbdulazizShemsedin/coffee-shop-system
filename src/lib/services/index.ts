import { getCafeApi } from '@/lib/api';
import {
  CreateOrderInput,
  CreatePaymentInput,
  MenuCatalogResponse,
} from '@/lib/api/client';
import {
  BillingMode,
  BillSummary,
  EditorialArticle,
  Order,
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

export interface SessionService {
  getCurrentSession(): Promise<TableSession>;
  requestBill(sessionId: string): Promise<TableSession>;
  reopenTable(sessionId: string): Promise<TableSession>;
  closeSession(sessionId: string): Promise<TableSession>;
  simulateSetStatus(status: TableSessionStatus): Promise<TableSession>;
  resetDemo(): Promise<TableSession>;
}

export interface QRCodeService {
  validateAndJoin(qrToken: string): Promise<TableSession>;
}

export interface MenuService {
  getCatalog(): Promise<MenuCatalogResponse>;
}

export interface ProductService {
  getBySlug(slug: string): Promise<Product>;
}

export interface OrderService {
  listForSession(sessionId: string): Promise<Order[]>;
  submit(input: CreateOrderInput): Promise<Order>;
  cancel(orderId: string): Promise<Order>;
}

export interface TrackingService {
  getOrder(orderId: string): Promise<Order>;
  advanceStage(orderId: string, nextStatus: OrderStatus): Promise<Order>;
  verifyOrder(orderId: string): Promise<Order>;
}

export interface StaffRequestService {
  list(sessionId: string): Promise<StaffRequest[]>;
  requestAssistance(input: {
    sessionId: string;
    type: StaffRequestType;
    message: string;
  }): Promise<StaffRequest>;
}

export interface BillingService {
  getSummary(params: {
    sessionId: string;
    mode: BillingMode;
    selectedSeats: SeatColor[];
    tipPercent: TipPercent;
  }): Promise<BillSummary>;
}

export interface PaymentService {
  getAvailability(): Promise<PaymentGatewayAvailability>;
  listAttempts(sessionId: string): Promise<PaymentAttempt[]>;
  initiate(input: CreatePaymentInput): Promise<PaymentAttempt>;
  setMockAvailability(
    availability: PaymentGatewayAvailability,
  ): Promise<PaymentGatewayAvailability>;
}

export interface ContentService {
  listArticles(): Promise<EditorialArticle[]>;
}

export const sessionService: SessionService = {
  getCurrentSession: () => getCafeApi().getCurrentSession(),
  requestBill: (sessionId) => getCafeApi().requestBill(sessionId),
  reopenTable: (sessionId) => getCafeApi().reopenTable(sessionId),
  closeSession: (sessionId) => getCafeApi().closeSession(sessionId),
  simulateSetStatus: (status) => {
    const api = getCafeApi();
    if (!api.simulateSetSessionStatus) {
      return Promise.reject(new Error('Not available in API mode'));
    }
    return api.simulateSetSessionStatus(status);
  },
  resetDemo: () => {
    const api = getCafeApi();
    if (!api.simulateResetDemo) {
      return Promise.reject(new Error('Not available in API mode'));
    }
    return api.simulateResetDemo();
  },
};

export const qrCodeService: QRCodeService = {
  validateAndJoin: (qrToken) => getCafeApi().scanQrCode(qrToken),
};

export const menuService: MenuService = {
  getCatalog: () => getCafeApi().getMenu(),
};

export const productService: ProductService = {
  getBySlug: (slug) => getCafeApi().getProductBySlug(slug),
};

export const orderService: OrderService = {
  listForSession: (sessionId) => getCafeApi().getOrders(sessionId),
  submit: (input) => getCafeApi().createOrder(input),
  cancel: (orderId) => getCafeApi().cancelOrder(orderId),
};

export const trackingService: TrackingService = {
  getOrder: (orderId) => getCafeApi().getOrderById(orderId),
  advanceStage: (orderId, nextStatus) => {
    const api = getCafeApi();
    if (!api.simulateAdvanceOrderStatus) {
      return Promise.reject(new Error('Not available in API mode'));
    }
    return api.simulateAdvanceOrderStatus(orderId, nextStatus);
  },
  verifyOrder: (orderId) => {
    const api = getCafeApi();
    if (!api.simulateVerifyOrder) {
      return Promise.reject(new Error('Not available in API mode'));
    }
    return api.simulateVerifyOrder(orderId);
  },
};

export const staffRequestService: StaffRequestService = {
  list: (sessionId) => getCafeApi().getStaffRequests(sessionId),
  requestAssistance: (input) => getCafeApi().requestStaffAssistance(input),
};

export const billingService: BillingService = {
  getSummary: (params) => getCafeApi().getBillSummary(params),
};

export const paymentService: PaymentService = {
  getAvailability: () => getCafeApi().getPaymentAvailability(),
  listAttempts: (sessionId) => getCafeApi().getPaymentAttempts(sessionId),
  initiate: (input) => getCafeApi().initiatePayment(input),
  setMockAvailability: (availability) => {
    const api = getCafeApi();
    if (!api.simulateSetPaymentAvailability) {
      return Promise.reject(new Error('Not available in API mode'));
    }
    return api.simulateSetPaymentAvailability(availability);
  },
};

export const contentService: ContentService = {
  listArticles: () => getCafeApi().getEditorialArticles(),
};
