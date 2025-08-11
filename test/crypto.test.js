import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyShopifyHmac, signOrder, readToken } from '../src/crypto.js';
import { normalisePhone, isCod } from '../src/phone.js';

const secret = 'test-secret-that-is-long-enough';

test('webhook hmac', () => {
  const body = Buffer.from('{"id":1}');
  const good = createHmac('sha256', 'whsec').update(body).digest('base64');
  assert.ok(verifyShopifyHmac(body, good, 'whsec'));
  assert.ok(!verifyShopifyHmac(body, good, 'other'));
  assert.ok(!verifyShopifyHmac(body, undefined, 'whsec'));
});

test('signed links round trip and reject tampering', () => {
  const token = signOrder(5551234567, secret);
  assert.equal(readToken(token, secret), '5551234567');

  const [, sig] = token.split('.');
  const forged = Buffer.from('5551234568').toString('base64url') + '.' + sig;
  assert.equal(readToken(forged, secret), null);
  assert.equal(readToken('garbage', secret), null);
});

test('phone numbers', () => {
  assert.equal(normalisePhone('0300 1234567'), '923001234567');
  assert.equal(normalisePhone('+92 300 1234567'), '923001234567');
  assert.equal(normalisePhone('0044 7700 900123'), '447700900123');
  assert.equal(normalisePhone('07700 900123', '44'), '447700900123');
  assert.equal(normalisePhone('123'), null);
  assert.equal(normalisePhone(null), null);
});

test('cod detection', () => {
  assert.ok(isCod({ payment_gateway_names: ['Cash on Delivery (COD)'] }));
  assert.ok(!isCod({ payment_gateway_names: ['shopify_payments'] }));
  assert.ok(!isCod({}));
});
