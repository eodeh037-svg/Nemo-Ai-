import assert from 'node:assert/strict';
import test from 'node:test';

import { isValidCurrencyCode, normalizeCurrencyCode, SUPPORTED_CURRENCY_CODES } from '../src/utils/currency.js';

test('supports the ISO 4217 codes required by Nemo', () => {
  for (const code of ['NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AUD', 'GHS', 'KES', 'ZAR', 'INR', 'AED', 'JPY']) {
    assert.ok(SUPPORTED_CURRENCY_CODES.includes(code), `${code} should be supported`);
    assert.equal(isValidCurrencyCode(code), true);
  }
});

test('normalizes codes and rejects invalid ISO 4217 codes', () => {
  assert.equal(normalizeCurrencyCode(' usd '), 'USD');
  assert.equal(isValidCurrencyCode('xyz'), false);
  assert.equal(isValidCurrencyCode('NG'), false);
  assert.equal(isValidCurrencyCode('123'), false);
});
