import {products} from './products.js';

async function inventory(db, session) {
  const rows = await db.collection('products')
    .find({_id: {$in: products.map(product => product.id)}}, {session}).toArray();
  const byId = new Map(rows.map(row => [row._id, row]));
  return products.map(product => byId.get(product.id)).filter(Boolean);
}

export async function catalog(db, session) {
  const inventoryRows = await inventory(db, session);
  const reserved = await db.collection('orders').aggregate([
    {$match: {cancelledAt:null, expiresAt: {$gt: new Date()}}},
    {$unwind: '$items'},
    {$group: {_id:'$items.id', quantity:{$sum:'$items.quantity'}}}
  ], {session}).toArray();
  const counts = new Map(reserved.map(row => [row._id, row.quantity]));
  return inventoryRows.map(({_id, name, price, category, stock, imagen, sku}) => ({
    id:_id, name, price, category, imagen, sku, available:Math.max(0, stock - (counts.get(_id) ?? 0))
  }));
}

export function validateItems(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > products.length) return null;
  const items = new Map();
  for (const item of raw) {
    if (!products.some(product => product.id === item?.id) || items.has(item.id) ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1) return null;
    items.set(item.id, {id:item.id, quantity:item.quantity});
  }
  return [...items.values()];
}

export async function reserve(db, id, cart, items, contact) {
  return db.client.withSession(session => session.withTransaction(async () => {
    // Las reservas simultáneas compiten por esta escritura y reintentan con stock actualizado.
    await db.collection('locks').updateOne({_id:'stock'}, {$inc:{version:1}}, {session});
    const orders = db.collection('orders');
    const existing = await orders.findOne({_id:id}, {session});
    if (existing) {
      const quantities = new Map(existing.items.map(item => [item.id, item.quantity]));
      if (existing.cart !== cart || quantities.size !== items.length ||
          items.some(item => quantities.get(item.id) !== item.quantity)) return {status:409};
      if (existing.cancelledAt || existing.expiresAt <= new Date()) return {status:410};
      return {status:200, order:existing};
    }

    const current = new Map((await catalog(db, session)).map(item => [item.id, item]));
    const lines = [];
    for (const item of items) {
      const product = current.get(item.id);
      if (!product || item.quantity > product.available) return {status:409};
      lines.push({...item, name:product.name, price:product.price});
    }
    const order = {_id:id, cart, items:lines, contact, expiresAt:new Date(Date.now() + 15 * 60000)};
    await orders.insertOne(order, {session});
    return {status:200, order};
  }));
}
