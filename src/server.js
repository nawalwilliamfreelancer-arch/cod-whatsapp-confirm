import 'dotenv/config';
import { createServer } from 'node:http';
import { verifyShopifyHmac, signOrder, readToken } from './crypto.js';
import { normalisePhone, isCod } from './phone.js';
import { getOrder, markOrder } from './shopify.js';
import { sendConfirmation } from './whatsapp.js';
import { askPage, donePage, errorPage } from './page.js';

const { PORT = 3000, PUBLIC_URL, WEBHOOK_SECRET, LINK_SECRET, DEFAULT_COUNTRY_CODE = '92' } = process.env;

if (!LINK_SECRET || LINK_SECRET.length < 24) {
  console.error('Set LINK_SECRET in .env to a random string of at least 24 characters');
  process.exit(1);
}

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 1_000_000) reject(new Error('Body too large'));
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const send = (res, status, body, type = 'text/html; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type });
  res.end(body);
};

async function handleWebhook(req, res) {
  const raw = await readBody(req);
  if (!verifyShopifyHmac(raw, req.headers['x-shopify-hmac-sha256'], WEBHOOK_SECRET)) {
    return send(res, 401, 'bad hmac', 'text/plain');
  }

  // Answer Shopify right away, it retries if we take longer than 5 seconds.
  send(res, 200, 'ok', 'text/plain');

  const order = JSON.parse(raw.toString('utf8'));
  if (!isCod(order)) return;

  const phone = normalisePhone(
    order.shipping_address?.phone || order.billing_address?.phone || order.phone,
    DEFAULT_COUNTRY_CODE
  );
  if (!phone) {
    console.log(`${order.name}: no usable phone number, skipped`);
    return;
  }

  const link = `${PUBLIC_URL}/c/${signOrder(order.id, LINK_SECRET)}`;
  try {
    await sendConfirmation({
      phone,
      name: order.shipping_address?.first_name || order.customer?.first_name,
      orderName: order.name,
      link,
    });
    console.log(`${order.name}: confirmation sent to ${phone}`);
  } catch (err) {
    console.error(`${order.name}: ${err.message}`);
  }
}

async function handleConfirm(req, res, token) {
  const orderId = readToken(token, LINK_SECRET);
  if (!orderId) return send(res, 404, errorPage('This link is not valid.'));

  const order = await getOrder(orderId);
  if (!order) return send(res, 404, errorPage('We could not find this order.'));
  if (order.cancelledAt) return send(res, 200, errorPage('This order was already cancelled.'));

  if (req.method === 'GET') return send(res, 200, askPage(order.name));

  const form = new URLSearchParams((await readBody(req)).toString());
  const answer = form.get('answer');
  if (answer !== 'confirm' && answer !== 'cancel') return send(res, 400, errorPage('Please choose an option.'));

  const already = order.tags.includes(answer === 'confirm' ? 'cod-confirmed' : 'cod-cancelled');
  if (!already) await markOrder(orderId, answer);

  console.log(`${order.name}: customer chose ${answer}`);
  send(res, 200, donePage(answer));
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'POST' && url.pathname === '/webhooks/orders-create') return await handleWebhook(req, res);

    const match = url.pathname.match(/^\/c\/([\w-]+\.[\w-]+)$/);
    if (match && (req.method === 'GET' || req.method === 'POST')) return await handleConfirm(req, res, match[1]);

    if (url.pathname === '/health') return send(res, 200, 'ok', 'text/plain');
    send(res, 404, 'not found', 'text/plain');
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, errorPage('Something went wrong, please try again.'));
  }
}).listen(PORT, () => console.log(`Listening on ${PORT}`));
