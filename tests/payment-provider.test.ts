import assert from 'node:assert/strict';
import test from 'node:test';

import { pickPaymentProvider } from '../src/lib/payment-provider';

test('a turned-off default or request falls back to an enabled provider', () => {
  assert.equal(pickPaymentProvider(['waffo'], 'paypal'), 'waffo');
  assert.equal(pickPaymentProvider(['waffo'], 'paypal', 'paypal'), 'waffo');
  assert.equal(pickPaymentProvider(['waffo'], undefined, ''), 'waffo');
});

test('an enabled choice wins, then the default', () => {
  const enabled = ['waffo', 'paypal'] as const;
  assert.equal(pickPaymentProvider(enabled, 'paypal', 'waffo'), 'paypal');
  assert.equal(pickPaymentProvider(enabled, undefined, 'paypal'), 'paypal');
  assert.equal(pickPaymentProvider(enabled, 'stripe', 'paypal'), 'paypal');
});

test('nothing enabled gives nothing', () => {
  assert.equal(pickPaymentProvider([], 'paypal'), undefined);
});
