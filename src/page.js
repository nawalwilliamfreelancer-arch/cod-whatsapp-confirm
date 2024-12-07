const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const layout = (body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Confirm your order</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:420px;margin:3rem auto;padding:0 1rem;text-align:center;color:#222}
  button{display:block;width:100%;padding:.9rem;margin:.6rem 0;font-size:1rem;border:0;border-radius:6px;cursor:pointer}
  .yes{background:#1f7a45;color:#fff}.no{background:#eee}
</style></head><body>${body}</body></html>`;

export const askPage = (orderName) =>
  layout(`<h1>Order ${esc(orderName)}</h1>
<p>Please confirm you still want this order delivered. You'll pay cash when it arrives.</p>
<form method="post"><button class="yes" name="answer" value="confirm">Yes, confirm my order</button>
<button class="no" name="answer" value="cancel">Cancel the order</button></form>`);

export const donePage = (answer) =>
  layout(
    answer === 'confirm'
      ? '<h1>Thank you!</h1><p>Your order is confirmed and will be shipped soon.</p>'
      : '<h1>Order cancelled</h1><p>No problem. If this was a mistake, just reply on WhatsApp.</p>'
  );

export const errorPage = (msg) => layout(`<h1>Sorry</h1><p>${esc(msg)}</p>`);
