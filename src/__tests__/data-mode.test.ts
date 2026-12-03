import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDataModeConfig } from '@/config/data-mode';
import { createCafeApi, resetCafeApiForTesting } from '@/lib/api';
import { HttpCafeApi } from '@/lib/api/http-cafe-api';
import { MockCafeApi } from '@/lib/api/mock-cafe-api';
import { useCafeStore } from '@/store/cafe-store';

describe('Data Mode Selection & API Error Isolation', () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    resetCafeApiForTesting();
    process.env = { ...origEnv };
  });

  afterEach(() => {
    process.env = origEnv;
    vi.restoreAllMocks();
    resetCafeApiForTesting();
  });

  it('selects MockCafeApi when NEXT_PUBLIC_DATA_MODE is mock or unset', () => {
    const cfg = getDataModeConfig(undefined, '');
    expect(cfg.mode).toBe('mock');
    expect(createCafeApi(cfg)).toBeInstanceOf(MockCafeApi);
  });

  it('selects HttpCafeApi when NEXT_PUBLIC_DATA_MODE is api and throws if API base URL is missing', () => {
    const missingUrlCfg = getDataModeConfig('api', '');
    expect(() => createCafeApi(missingUrlCfg)).toThrow(/NEXT_PUBLIC_API_BASE_URL/);

    const validCfg = getDataModeConfig('api', 'https://api.bunahouse.example');
    expect(validCfg.mode).toBe('api');
    expect(createCafeApi(validCfg)).toBeInstanceOf(HttpCafeApi);
  });

  it('never silently falls back to mock data when API mode backend fails', async () => {
    process.env.NEXT_PUBLIC_DATA_MODE = 'api';
    process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.bunahouse.example';
    resetCafeApiForTesting();

    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new Error('Backend connection refused'),
    );

    useCafeStore.setState({
      hydrated: false,
      initializing: false,
      apiError: null,
      products: [],
      categories: [],
    });

    await useCafeStore.getState().initialize();

    const state = useCafeStore.getState();
    expect(state.hydrated).toBe(true);
    expect(state.apiError).toContain('Backend connection refused');
    expect(state.products).toHaveLength(0);
    expect(state.categories).toHaveLength(0);
    expect(state.session.id).toBe('');
  });
});
