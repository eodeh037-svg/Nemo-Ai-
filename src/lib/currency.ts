export type CurrencyOption = {
  code: string;
  name: string;
  symbol: string;
};

export const COMMON_CURRENCY_CODES = [
  'NGN',
  'USD',
  'GBP',
  'EUR',
  'CAD',
  'AUD',
  'GHS',
  'KES',
  'ZAR',
  'INR',
  'AED',
  'JPY',
] as const;

const COMMON_CURRENCY_NAMES: Record<string, string> = {
  NGN: 'Nigerian Naira',
  USD: 'US Dollar',
  GBP: 'British Pound',
  EUR: 'Euro',
  CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar',
  GHS: 'Ghanaian Cedi',
  KES: 'Kenyan Shilling',
  ZAR: 'South African Rand',
  INR: 'Indian Rupee',
  AED: 'UAE Dirham',
  JPY: 'Japanese Yen',
};

// Required display symbols are kept explicit so the selector does not depend on
// locale-specific ICU narrow-symbol differences.
const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
  CAD: 'C$',
  AUD: 'A$',
  GHS: 'GH₵',
  KES: 'KSh',
  ZAR: 'R',
  INR: '₹',
  AED: 'د.إ',
  JPY: '¥',
};

type IntlWithSupportedValues = typeof Intl & {
  supportedValuesOf?: (key: 'currency') => string[];
};

const FALLBACK_CODES = [
  ...COMMON_CURRENCY_CODES,
  'ARS',
  'BDT',
  'BRL',
  'CHF',
  'CLP',
  'CNY',
  'COP',
  'DKK',
  'EGP',
  'HKD',
  'HUF',
  'IDR',
  'ILS',
  'KRW',
  'MAD',
  'MXN',
  'MYR',
  'NOK',
  'NZD',
  'PEN',
  'PHP',
  'PKR',
  'PLN',
  'RON',
  'SEK',
  'SGD',
  'THB',
  'TRY',
  'TWD',
  'UGX',
  'UAH',
  'VND',
];

const intlWithSupportedValues = Intl as IntlWithSupportedValues;

export const ISO_CURRENCY_CODES: string[] = Array.from(
  new Set([
    ...FALLBACK_CODES,
    ...(typeof intlWithSupportedValues.supportedValuesOf === 'function'
      ? intlWithSupportedValues.supportedValuesOf('currency')
      : []),
  ]),
).sort();

const ISO_CURRENCY_CODE_SET = new Set(ISO_CURRENCY_CODES);

// Hermes on older React Native releases may not ship Intl.DisplayNames.
const displayNames: { of: (code: string) => string | undefined } = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'currency' });
  } catch {
    return { of: () => undefined };
  }
})();

export const normalizeCurrencyCode = (value: string): string => value.trim().toUpperCase();

export const isIsoCurrencyCode = (value: string): boolean =>
  ISO_CURRENCY_CODE_SET.has(normalizeCurrencyCode(value));

const deriveSymbol = (code: string): string => {
  try {
    const parts = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value ?? code;
  } catch {
    return code;
  }
};

export const getCurrencySymbol = (code: string): string => {
  const normalized = normalizeCurrencyCode(code);
  return CURRENCY_SYMBOLS[normalized] ?? deriveSymbol(normalized);
};

export const getCurrencyName = (code: string): string => {
  const normalized = normalizeCurrencyCode(code);
  return COMMON_CURRENCY_NAMES[normalized] ?? displayNames.of(normalized) ?? normalized;
};

export const getCurrencyOption = (code: string): CurrencyOption => {
  const normalized = normalizeCurrencyCode(code);
  return {
    code: normalized,
    name: getCurrencyName(normalized),
    symbol: getCurrencySymbol(normalized),
  };
};

const commonRank = (code: string) => {
  const index = COMMON_CURRENCY_CODES.indexOf(code as (typeof COMMON_CURRENCY_CODES)[number]);
  return index === -1 ? COMMON_CURRENCY_CODES.length : index;
};

export const CURRENCY_OPTIONS: CurrencyOption[] = ISO_CURRENCY_CODES.map(getCurrencyOption).sort((a, b) => {
  const commonDifference = commonRank(a.code) - commonRank(b.code);
  if (commonDifference !== 0) return commonDifference;
  return a.name.localeCompare(b.name) || a.code.localeCompare(b.code);
});

export const searchCurrencies = (query: string): CurrencyOption[] => {
  const term = query.trim().toLowerCase();
  if (!term) return CURRENCY_OPTIONS;

  return CURRENCY_OPTIONS.filter((option) =>
    `${option.name} ${option.code} ${option.symbol}`.toLowerCase().includes(term),
  );
};

export type FormatMoneyOptions = {
  locale?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
};

export const formatMoney = (amount: number, currencyCode: string, options: FormatMoneyOptions = {}): string => {
  const code = normalizeCurrencyCode(currencyCode);
  const value = Number.isFinite(amount) ? amount : 0;
  const locale = options.locale ?? 'en';
  const symbol = getCurrencySymbol(code);

  try {
    const base = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    });
    const defaultFractionDigits = base.resolvedOptions().minimumFractionDigits ?? 2;
    const fractionDigits = options.minimumFractionDigits ?? (Number.isInteger(value) ? 0 : defaultFractionDigits);
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: options.maximumFractionDigits ?? fractionDigits,
    });

    if (typeof formatter.formatToParts === 'function') {
      return formatter
        .formatToParts(value)
        .map((part) => (part.type === 'currency' ? symbol : part.value))
        .join('');
    }
    return formatter.format(value);
  } catch {
    // Very old Hermes builds may lack currency Intl data entirely.
    try {
      const digits = value.toLocaleString(locale, {
        minimumFractionDigits: options.minimumFractionDigits ?? 0,
        maximumFractionDigits: options.maximumFractionDigits ?? 2,
      });
      return `${symbol}${digits}`;
    } catch {
      return `${symbol}${String(value)}`;
    }
  }
};

export const parseMoney = (value: string): number | null => {
  const cleaned = value.replace(/[^\d.-]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '.') return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
};
