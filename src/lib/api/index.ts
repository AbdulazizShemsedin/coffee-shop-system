import { CafeApiClient } from './client';
import { HttpCafeApi } from './http-cafe-api';
import { MockCafeApi } from './mock-cafe-api';

const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS !== 'false';
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

let clientInstance: CafeApiClient | null = null;

export function getCafeApi(): CafeApiClient {
  if (!clientInstance) {
    if (!useMocks && apiBaseUrl) {
      clientInstance = new HttpCafeApi(apiBaseUrl);
    } else {
      clientInstance = new MockCafeApi();
    }
  }
  return clientInstance;
}

export const cafeApi = getCafeApi();
export { ApiError } from './client';
export type { CafeApiClient } from './client';
