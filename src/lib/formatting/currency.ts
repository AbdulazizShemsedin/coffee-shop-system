import { PRICING_CONFIG } from '@/config/pricing';

/**
 * Formats integer minor units (100 minor = 1 ETB) into display currency.
 */
export function formatEtb(
  amountMinor: number,
  options: { decimals?: boolean; includeSymbol?: boolean } = {},
): string {
  const { decimals = true, includeSymbol = true } = options;
  const major = amountMinor / PRICING_CONFIG.minorUnitsPerMajor;
  const formatted = decimals
    ? major.toFixed(2)
    : Number.isInteger(major)
      ? major.toFixed(0)
      : major.toFixed(2);
  return includeSymbol ? `${formatted} ${PRICING_CONFIG.currencyCode}` : formatted;
}

export function formatShortEtb(amountMinor: number): string {
  const isWhole = amountMinor % PRICING_CONFIG.minorUnitsPerMajor === 0;
  return formatEtb(amountMinor, { decimals: !isWhole, includeSymbol: true });
}
