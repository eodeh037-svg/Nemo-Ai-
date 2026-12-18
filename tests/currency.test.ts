import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatMoney,
  getCurrencyOption,
  isIsoCurrencyCode,
  parseMoney,
  searchCurrencies,
} from '../src/lib/currency.ts';

test('formats amounts using the selected ISO currency', () => {
  assert.equal(formatMoney(1234567, 'NGN'), '₦1,234,567');
  assert.equal(formatMoney(1234.5, 'USD'), '$1,234.50');
  assert.equal(formatMoney(1234.5, 'JPY'), '¥1,235');
});

test('exposes name, code and symbol for common currencies', () => {
  assert.deepEqual(getCurrencyOption('NGN'), {
    code: 'NGN',
    name: 'Nigerian Naira',
    symbol: '₦',
  });
  assert.equal(getCurrencyOption('AED').symbol, 'د.إ');
  assert.equal(getCurrencyOption('KES').symbol, 'KSh');
});

test('searches by name, code and symbol and validates ISO codes', () => {
  assert.ok(searchCurrencies('naira').some((option) => option.code === 'NGN'));
  assert.ok(searchCurrencies('usd').some((option) => option.code === 'USD'));
  assert.ok(isIsoCurrencyCode('eur'));
  assert.equal(isIsoCurrencyCode('XYZ'), false);
});

test('parses user-entered amounts without currency symbols', () => {
  assert.equal(parseMoney('₦12,500.75'), 12500.75);
  assert.equal(parseMoney(''), null);
});
