import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyShopifyHmac(rawBody, header, secret) {
  if (!header || !secret) return false;
  const digest = createHmac('sha256', secret).update(rawBody).digest('base64');
  const a = Buffer.from(digest);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

// token = base64url(orderId) + "." + first 16 bytes of HMAC
export function signOrder(orderId, secret) {
  const id = Buffer.from(String(orderId)).toString('base64url');
  const sig = createHmac('sha256', secret).update(id).digest().subarray(0, 16).toString('base64url');
  return `${id}.${sig}`;
}

export function readToken(token, secret) {
  const [id, sig] = String(token).split('.');
  if (!id || !sig) return null;
  const expected = signOrder(Buffer.from(id, 'base64url').toString(), secret).split('.')[1];
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return Buffer.from(id, 'base64url').toString();
}
