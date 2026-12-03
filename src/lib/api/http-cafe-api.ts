import {
  ApiErrorPayload,
  BillingMode,
  BillSummary,
  EditorialArticle,
  Order,
  PaymentAttempt,
  PaymentGatewayAvailability,
  Product,
  SeatColor,
  StaffRequest,
  StaffRequestType,
  TableSession,
  TipPercent,
} from '@/types/domain';
import {
  ApiError,
  CafeApiClient,
  CreateOrderInput,
  CreatePaymentInput,
  MenuCatalogResponse,
} from './client';

export class HttpCafeApi implements CafeApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      let payload: ApiErrorPayload = {
        code: 'NOT_FOUND',
        message: `Request failed with status ${res.status}`,
      };
      try {
        payload = (await res.json()) as ApiErrorPayload;
      } catch {
        // Fallback envelope
      }
      throw new ApiError(payload);
    }
    return (await res.json()) as T;
  }

  getCurrentSession(): Promise<TableSession> {
    return this.request<TableSession>('/api/v1/sessions/current');
  }

  scanQrCode(qrToken: string): Promise<TableSession> {
    return this.request<TableSession>('/api/v1/sessions/scan', {
      method: 'POST',
      body: JSON.stringify({ qrToken }),
    });
  }

  requestBill(sessionId: string): Promise<TableSession> {
    return this.request<TableSession>(`/api/v1/sessions/${sessionId}/request-bill`, {
      method: 'POST',
    });
  }

  reopenTable(sessionId: string): Promise<TableSession> {
    return this.request<TableSession>(`/api/v1/sessions/${sessionId}/reopen`, {
      method: 'POST',
    });
  }

  closeSession(sessionId: string): Promise<TableSession> {
    return this.request<TableSession>(`/api/v1/sessions/${sessionId}/close`, {
      method: 'POST',
    });
  }

  getMenu(): Promise<MenuCatalogResponse> {
    return this.request<MenuCatalogResponse>('/api/v1/menu');
  }

  getProductBySlug(slug: string): Promise<Product> {
    return this.request<Product>(`/api/v1/menu/products/${slug}`);
  }

  getOrders(sessionId: string): Promise<Order[]> {
    return this.request<Order[]>(`/api/v1/sessions/${sessionId}/orders`);
  }

  getOrderById(orderId: string): Promise<Order> {
    return this.request<Order>(`/api/v1/orders/${orderId}`);
  }

  createOrder(input: CreateOrderInput): Promise<Order> {
    return this.request<Order>(`/api/v1/sessions/${input.sessionId}/orders`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  cancelOrder(orderId: string): Promise<Order> {
    return this.request<Order>(`/api/v1/orders/${orderId}/cancel`, {
      method: 'POST',
    });
  }

  getStaffRequests(sessionId: string): Promise<StaffRequest[]> {
    return this.request<StaffRequest[]>(`/api/v1/sessions/${sessionId}/staff-requests`);
  }

  requestStaffAssistance(input: {
    sessionId: string;
    type: StaffRequestType;
    message: string;
  }): Promise<StaffRequest> {
    return this.request<StaffRequest>(
      `/api/v1/sessions/${input.sessionId}/staff-requests`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  getBillSummary(params: {
    sessionId: string;
    mode: BillingMode;
    selectedSeats: SeatColor[];
    tipPercent: TipPercent;
  }): Promise<BillSummary> {
    const query = new URLSearchParams({
      mode: params.mode,
      seats: params.selectedSeats.join(','),
      tipPercent: String(params.tipPercent),
    });
    return this.request<BillSummary>(
      `/api/v1/sessions/${params.sessionId}/bill?${query.toString()}`,
    );
  }

  getPaymentAvailability(): Promise<PaymentGatewayAvailability> {
    return this.request<PaymentGatewayAvailability>('/api/v1/payments/availability');
  }

  getPaymentAttempts(sessionId: string): Promise<PaymentAttempt[]> {
    return this.request<PaymentAttempt[]>(
      `/api/v1/sessions/${sessionId}/payments`,
    );
  }

  initiatePayment(input: CreatePaymentInput): Promise<PaymentAttempt> {
    return this.request<PaymentAttempt>(
      `/api/v1/sessions/${input.sessionId}/payments`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  getEditorialArticles(): Promise<EditorialArticle[]> {
    return this.request<EditorialArticle[]>('/api/v1/content/articles');
  }
}
