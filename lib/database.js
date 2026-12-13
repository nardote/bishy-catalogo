import { MongoClient } from 'mongodb';
import { products } from './products.js';

let connection;

async function connect(uri) {
  const client = new MongoClient(uri, {maxPoolSize: 5, serverSelectionTimeoutMS: 5000});
  try {
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || 'bishu');
    await db.collection('orders').createIndex({expiresAt: 1});
    await db.collection('products').bulkWrite(products.map(product => ({
      updateOne: {
        filter: {_id: product.id},
        // Completa los campos nuevos sin sobrescribir valores guardados.
        update: [{$replaceWith: {$mergeObjects: [{$literal: product}, '$$ROOT']}}],
        upsert: true
      }
    })));
    await db.collection('locks').updateOne({_id:'stock'}, {$setOnInsert:{version:0}}, {upsert:true});
    return db;
  } catch (error) {
    await client.close();
    throw error;
  }
}

export function database() {
  if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI.');
  connection ??= connect(process.env.MONGODB_URI).catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}
