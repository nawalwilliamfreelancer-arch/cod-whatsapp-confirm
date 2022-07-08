# Shopify COD Confirm

Fake and impulse cash on delivery orders cost money: courier charges both ways and stock stuck in transit. This little server asks every COD customer to confirm their order before it ships.

1. Shopify sends an `orders/create` webhook
2. If the order was placed with Cash on Delivery, the customer gets a WhatsApp message with **Confirm** and **Cancel** links
3. Clicking a link tags the order `cod-confirmed` or `cod-cancelled` and adds a note to the timeline

Your team then ships only `cod-confirmed` orders (filter the orders list by tag) and calls the rest.

No database. The links are signed with HMAC, so they can't be guessed or changed to point at another order.

## Setup

```bash
npm install
cp .env.example .env
npm start
```

1. Create a custom app in Shopify admin with `read_orders` and `write_orders`
2. Under the app's **Webhooks**, subscribe `orders/create` to `https://your-server/webhooks/orders-create`
3. Copy the webhook signing secret into `WEBHOOK_SECRET`
4. Set `PUBLIC_URL` to wherever this runs (Render, Railway and a small VPS all work)

## WhatsApp

Messages go out through the WhatsApp Cloud API with an approved template. The template needs three body variables:

```
Hi {{1}}, thanks for your order {{2}}.
Please confirm it so we can ship: {{3}}
```

`{{3}}` gets a short page link where the customer picks Confirm or Cancel. Leave `WA_TOKEN` empty while testing and the link is printed to the console instead.

Phone numbers are normalised to international format. Local numbers starting with `0` get `DEFAULT_COUNTRY_CODE` added (92 by default, change it for your market).

## Endpoints

| Route | |
|---|---|
| `POST /webhooks/orders-create` | Shopify webhook, HMAC checked |
| `GET /c/:token` | Confirm/cancel page for the customer |
| `POST /c/:token` | Records the answer |
| `GET /health` | Returns `ok` |

## Tests

```bash
npm test
```

## License

MIT
