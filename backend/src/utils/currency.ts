type IntlWithSupportedValues = typeof Intl & {
  supportedValuesOf?: (key: 'currency') => string[];
};

// ICU's currency list is maintained with ISO 4217 changes. The fallback keeps
// validation usable on older runtimes that do not expose supportedValuesOf.
const FALLBACK_CURRENCY_CODES = [
  'AED',
  'ARS',
  'AUD',
  'BDT',
  'BRL',
  'CAD',
  'CHF',
  'CLP',
  'CNY',
  'COP',
  'DKK',
  'EGP',
  'EUR',
  'GBP',
  'GHS',
  'HKD',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'JPY',
  'KES',
  'KRW',
  'MAD',
  'MXN',
  'MYR',
  'NGN',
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
  'USD',
  'VND',
  'ZAR',
];

const intlWithSupportedValues = Intl as IntlWithSupportedValues;

export const SUPPORTED_CURRENCY_CODES: string[] = Array.from(
  new Set([
    ...FALLBACK_CURRENCY_CODES,
    ...(typeof intlWithSupportedValues.supportedValuesOf === 'function'
      ? intlWithSupportedValues.supportedValuesOf('currency')
      : []),
  ]),
);

const SUPPORTED_CURRENCY_CODE_SET = new Set(SUPPORTED_CURRENCY_CODES);

export const normalizeCurrencyCode = (value: string): string => value.trim().toUpperCase();

export const isValidCurrencyCode = (value: string): boolean =>
  SUPPORTED_CURRENCY_CODE_SET.has(normalizeCurrencyCode(value));
