import {products} from './products.js';

export async function catalog(connection) {
  const {rows} = await connection.query(`
    SELECT r.product, SUM(r.quantity)::integer AS quantity
    FROM bishu_reservations AS r
    JOIN bishu_orders AS o ON o.id = r.order_id
    WHERE o.expires_at > NOW()
    GROUP BY r.product
  `);
  const counts = new Map(rows.map(row => [row.product, row.quantity]));
  return products.map(({stock, ...product}) => ({
    ...product, available: Math.max(0, stock - (counts.get(product.id) ?? 0))
  }));
}

export function validateItems(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > products.length) return null;
  const items = new Map();
  for (const item of raw) {
    const product = products.find(product => product.id === item?.id);
    if (!product || items.has(product.id) || !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 || item.quantity > product.stock) return null;
    items.set(product.id, {id:product.id, name:product.name, price:product.price, quantity:item.quantity});
  }
  return [...items.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export async function reserve(db, id, cart, items) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    // Serializa la comprobación y la escritura del stock entre instancias de Vercel.
    await client.query('SELECT pg_advisory_xact_lock(825106341)');
    const {rows:[existing]} = await client.query(
      'SELECT cart, items, expires_at, mail_sent_at FROM bishu_orders WHERE id = $1', [id]);
    let result;
    if (existing) {
      const quantities = new Map(existing.items.map(item => [item.id, item.quantity]));
      const matches = quantities.size === items.length && items.every(item => quantities.get(item.id) === item.quantity);
      result = existing.cart !== cart || !matches ? {status:409}
        : existing.expires_at.getTime() <= Date.now() ? {status:410}
        : {status:200, order:existing};
    } else {
      const available = new Map((await catalog(client)).map(item => [item.id, item.available]));
      if (items.some(item => item.quantity > available.get(item.id))) {
        result = {status:409};
      } else {
        const {rows:[order]} = await client.query(`
          INSERT INTO bishu_orders (id, cart, expires_at, items)
          VALUES ($1, $2, NOW() + INTERVAL '15 minutes', $3::jsonb)
          RETURNING items, expires_at, mail_sent_at
        `, [id, cart, JSON.stringify(items)]);
        await client.query(`
          INSERT INTO bishu_reservations (order_id, product, quantity)
          SELECT $1, item.id, item.quantity
          FROM jsonb_to_recordset($2::jsonb) AS item(id text, quantity integer)
        `, [id, JSON.stringify(items)]);
        result = {status:200, order};
      }
    }
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
