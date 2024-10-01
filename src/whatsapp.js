export async function sendConfirmation({ phone, name, orderName, link }) {
  const { WA_TOKEN, WA_PHONE_ID, WA_TEMPLATE = 'cod_confirm', WA_LANG = 'en' } = process.env;

  if (!WA_TOKEN || !WA_PHONE_ID) {
    console.log(`[no WhatsApp config] ${orderName} -> ${phone}: ${link}`);
    return;
  }

  const res = await fetch(`https://graph.facebook.com/v20.0/${WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${WA_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      type: 'template',
      template: {
        name: WA_TEMPLATE,
        language: { code: WA_LANG },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: name || 'there' },
              { type: 'text', text: orderName },
              { type: 'text', text: link },
            ],
          },
        ],
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`WhatsApp API ${res.status}: ${await res.text()}`);
  }
}
