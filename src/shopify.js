const { SHOP, ADMIN_TOKEN, API_VERSION = '2025-07' } = process.env;

async function gql(query, variables) {
  const res = await fetch(`https://${SHOP}/admin/api/${API_VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': ADMIN_TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data;
}

export async function getOrder(id) {
  const data = await gql(
    `query ($id: ID!) { order(id: $id) { id name tags cancelledAt displayFulfillmentStatus } }`,
    { id: `gid://shopify/Order/${id}` }
  );
  return data.order;
}

export async function markOrder(id, answer) {
  const gid = `gid://shopify/Order/${id}`;
  const tag = answer === 'confirm' ? 'cod-confirmed' : 'cod-cancelled';
  const other = answer === 'confirm' ? 'cod-cancelled' : 'cod-confirmed';

  await gql(
    `mutation ($id: ID!, $add: [String!]!, $remove: [String!]!) {
      a: tagsAdd(id: $id, tags: $add) { userErrors { message } }
      r: tagsRemove(id: $id, tags: $remove) { userErrors { message } }
    }`,
    { id: gid, add: [tag], remove: [other] }
  );

  const note = answer === 'confirm' ? 'Customer confirmed the COD order' : 'Customer cancelled the COD order';
  await gql(
    `mutation ($input: CommentCreateInput!) { commentCreate(input: $input) { userErrors { message } } }`,
    { input: { subjectId: gid, body: `${note} via WhatsApp link.` } }
  ).catch(() => {
    // commentCreate isn't available on every API version; the tag is what matters.
  });
}
