// Returns digits only in international format, or null if it doesn't look like a phone.
export function normalisePhone(raw, defaultCountry = '92') {
  if (!raw) return null;
  let digits = String(raw).replace(/[^\d+]/g, '');

  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = defaultCountry + digits.slice(1);

  digits = digits.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function isCod(order) {
  const names = order.payment_gateway_names || [];
  return names.some((n) => /cash on delivery|\bcod\b/i.test(n));
}
