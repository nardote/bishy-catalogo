import {database} from '../../../lib/database.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const tokenPattern = /^[0-9a-f]{64}$/;

function credentials(fields) {
  const id = fields.get('id');
  const token = fields.get('token');
  if (typeof id !== 'string' || !uuid.test(id) ||
      typeof token !== 'string' || !tokenPattern.test(token)) return null;
  return {_id:id, cancelToken:token};
}

function page(title, content, status = 200) {
  return new Response(`<!doctype html>
<html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Bishú</title>
<style>
body{margin:0;background:#f6f8f3;color:#212a24;font:1rem/1.5 system-ui,sans-serif}
main{max-width:28rem;margin:12vh auto;padding:1.5rem;background:white;border-radius:1rem}
h1{font-family:Georgia,serif}
button{padding:.65rem 1rem;border:0;border-radius:.5rem;background:#c33a64;color:white;font:inherit;cursor:pointer}
a{color:#a62c51}
</style></head><body><main><h1>${title}</h1>${content}<p><a href="/">Volver al catálogo</a></p></main></body></html>`, {
    status,
    headers:{'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
      'Referrer-Policy':'no-referrer', 'X-Robots-Tag':'noindex'}
  });
}

const invalid = () => page('Enlace inválido', '<p>No encontramos la reserva asociada a este enlace.</p>', 404);
const cancelled = () => page('Reserva cancelada', '<p>Las unidades volvieron a estar disponibles.</p>');
const expired = () => page('Reserva vencida', '<p>Las unidades ya se liberaron.</p>');
const unavailable = () => page('Probá de nuevo', '<p>Por el momento no podemos consultar tu reserva.</p>', 503);

export async function GET(request) {
  const filter = credentials(request.nextUrl.searchParams);
  if (!filter) return invalid();
  try {
    const order = await (await database()).collection('orders').findOne(filter, {
      projection:{expiresAt:1, cancelledAt:1}
    });
    if (!order) return invalid();
    if (order.cancelledAt) return cancelled();
    if (order.expiresAt <= new Date()) return expired();
    return page('Cancelar reserva', `<p>Si confirmás, los productos volverán a estar disponibles.</p>
<form method="post" action="/reservas/cancelar">
  <input type="hidden" name="id" value="${filter._id}">
  <input type="hidden" name="token" value="${filter.cancelToken}">
  <button>Cancelar reserva</button>
</form>`);
  } catch {
    return unavailable();
  }
}

export async function POST(request) {
  const fields = await request.formData().catch(() => null);
  const filter = fields && credentials(fields);
  if (!filter) return invalid();
  try {
    const orders = (await database()).collection('orders');
    const now = new Date();
    const result = await orders.updateOne({...filter, cancelledAt:null, expiresAt:{$gt:now}},
      {$set:{cancelledAt:now}});
    if (result.modifiedCount) return cancelled();
    const order = await orders.findOne(filter, {projection:{cancelledAt:1}});
    return !order ? invalid() : order.cancelledAt ? cancelled() : expired();
  } catch {
    return unavailable();
  }
}
