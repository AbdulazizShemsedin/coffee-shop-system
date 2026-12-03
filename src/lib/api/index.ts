import { DataMode, getDataModeConfig } from '@/config/data-mode';
import { CafeApiClient } from './client';
import { HttpCafeApi } from './http-cafe-api';
import { MockCafeApi } from './mock-cafe-api';

let clientInstance: CafeApiClient | null = null;
let activeMode: DataMode | null = null;

export function createCafeApi(config = getDataModeConfig()): CafeApiClient {
  if (config.mode === 'api') {
    if (!config.apiBaseUrl) {
      throw new Error(
        'NEXT_PUBLIC_DATA_MODE=api requires NEXT_PUBLIC_API_BASE_URL to be configured.',
      );
    }
    return new HttpCafeApi(config.apiBaseUrl);
  }
  return new MockCafeApi();
}

export function getCafeApi(): CafeApiClient {
  const config = getDataModeConfig();
  if (!clientInstance || activeMode !== config.mode) {
    clientInstance = createCafeApi(config);
    activeMode = config.mode;
  }
  return clientInstance;
}

export function resetCafeApiForTesting(): void {
  clientInstance = null;
  activeMode = null;
}

export const cafeApi: CafeApiClient = {
  getCurrentSession: () => getCafeApi().getCurrentSession(),
  scanQrCode: (qrToken) => getCafeApi().scanQrCode(qrToken),
  requestBill: (sessionId) => getCafeApi().requestBill(sessionId),
  reopenTable: (sessionId) => getCafeApi().reopenTable(sessionId),
  closeSession: (sessionId) => getCafeApi().closeSession(sessionId),
  getMenu: () => getCafeApi().getMenu(),
  getProductBySlug: (slug) => getCafeApi().getProductBySlug(slug),
  getOrders: (sessionId) => getCafeApi().getOrders(sessionId),
  getOrderById: (orderId) => getCafeApi().getOrderById(orderId),
  createOrder: (input) => getCafeApi().createOrder(input),
  cancelOrder: (orderId) => getCafeApi().cancelOrder(orderId),
  getStaffRequests: (sessionId) => getCafeApi().getStaffRequests(sessionId),
  requestStaffAssistance: (input) => getCafeApi().requestStaffAssistance(input),
  getBillSummary: (params) => getCafeApi().getBillSummary(params),
  getPaymentAvailability: () => getCafeApi().getPaymentAvailability(),
  getPaymentAttempts: (sessionId) => getCafeApi().getPaymentAttempts(sessionId),
  initiatePayment: (input) => getCafeApi().initiatePayment(input),
  getEditorialArticles: () => getCafeApi().getEditorialArticles(),
  simulateSetSessionStatus: (status) => {
    const api = getCafeApi();
    return api.simulateSetSessionStatus
      ? api.simulateSetSessionStatus(status)
      : Promise.reject(new Error('Simulation controls are unavailable in API mode.'));
  },
  simulateAdvanceOrderStatus: (orderId, nextStatus) => {
    const api = getCafeApi();
    return api.simulateAdvanceOrderStatus
      ? api.simulateAdvanceOrderStatus(orderId, nextStatus)
      : Promise.reject(new Error('Simulation controls are unavailable in API mode.'));
  },
  simulateVerifyOrder: (orderId) => {
    const api = getCafeApi();
    return api.simulateVerifyOrder
      ? api.simulateVerifyOrder(orderId)
      : Promise.reject(new Error('Simulation controls are unavailable in API mode.'));
  },
  simulateSetPaymentAvailability: (avail) => {
    const api = getCafeApi();
    return api.simulateSetPaymentAvailability
      ? api.simulateSetPaymentAvailability(avail)
      : Promise.reject(new Error('Simulation controls are unavailable in API mode.'));
  },
  simulateResetDemo: () => {
    const api = getCafeApi();
    return api.simulateResetDemo
      ? api.simulateResetDemo()
      : Promise.reject(new Error('Simulation controls are unavailable in API mode.'));
  },
};

export { ApiError } from './client';
export type { CafeApiClient } from './client';
