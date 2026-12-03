export type DataMode = 'mock' | 'api';

export interface DataModeConfig {
  mode: DataMode;
  apiBaseUrl: string;
}

export function getDataModeConfig(
  rawMode: string | undefined = process.env.NEXT_PUBLIC_DATA_MODE,
  rawBaseUrl: string | undefined = process.env.NEXT_PUBLIC_API_BASE_URL,
  legacyUseMocks: string | undefined = process.env.NEXT_PUBLIC_USE_MOCKS,
): DataModeConfig {
  let mode: DataMode = 'mock';
  if (rawMode === 'api' || rawMode === 'mock') {
    mode = rawMode;
  } else if (legacyUseMocks === 'false') {
    mode = 'api';
  }

  return {
    mode,
    apiBaseUrl: (rawBaseUrl ?? '').trim(),
  };
}
