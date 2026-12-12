import {randomBytes, randomUUID} from 'node:crypto';
import {products} from '../../../lib/products.js';
import {database} from '../../../lib/database.js';
import {reservationMailer} from '../../../lib/mail.js';
import {catalog, reserve, validateItems} from '../../../lib/reservations.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const cookie = 'bishu_cart';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {status, headers: {'Cache-Control':'no-store', ...headers}});

function cartId(request) {
  const id = request.cookies.get(cookie)?.value;
  return id && uuid.test(id) ? id : undefined;
}

export async function GET(request) {
  const headers = cartId(request) ? {} : {
    'Set-Cookie': cookie + '=' + randomUUID() + '; Path=/; Max-Age=86400; HttpOnly; SameSite=Strict' +
      (request.nextUrl.protocol === 'https:' ? '; Secure' : '')
  };
  if (process.env.MONGODB_URI) {
    try {
      return json(await catalog(await database()), 200, headers);
    } catch (error) {
      console.error('Falló la lectura del stock:', error.code ?? error.name);
    }
  }
  const listing = products.map(({stock, ...product}) => ({
    ...product, available: stock, stockPending: true
  }));
  return json(listing, 200, headers);
}

export async function POST(request) {
  const cart = cartId(request);
  if (!cart || request.headers.get('origin') !== request.nextUrl.origin) {
    return json({error:'Recargá el catálogo antes de reservar.'}, 403);
  }
  const body = await request.json().catch(() => null);
  const id = body?.id;
  const items = validateItems(body?.items);
  if (body?.action !== 'reserve' || typeof id !== 'string' || !uuid.test(id) || !items) {
    return json({error:'Revisá los productos y las cantidades de tu selección.'}, 400);
  }

  const name = typeof body.contact?.name === 'string' ? body.contact.name.trim() : '';
  const phone = typeof body.contact?.phone === 'string' ? body.contact.phone.trim() : '';
  const digits = phone.replace(/\D/g, '').length;
  if (!name || name.length > 100 || /[\r\n]/.test(name) ||
      !/^[+0-9(). -]{1,40}$/.test(phone) || digits < 6 || digits > 20) {
    return json({error:'Ingresá tu nombre y un teléfono válido.'}, 400);
  }
  const contact = {name, phone};

  try {
    const mail = reservationMailer();
    if (!mail) return json({error:'El correo de reservas todavía no está configurado.'}, 503);
    const db = await database();
    const {status, order} = await reserve(db, id, cart, items, contact);
    if (!order) return json({
      error: status === 410 ? 'La reserva venció. Revisá la selección y volvé a reservar.'
        : 'Cambió la disponibilidad. Revisá las cantidades antes de reservar.',
      products: await catalog(db)
    }, status);

    const orders = db.collection('orders');
    if (!order.mailSentAt) {
      const cancelToken = order.cancelToken ?? randomBytes(32).toString('hex');
      const claim = await orders.updateOne({
        _id:id, mailSentAt:null, cancelledAt:null,
        $or:[{mailClaimedUntil:null}, {mailClaimedUntil:{$lte:new Date()}}]
      }, {$set:{cancelToken, mailClaimedUntil:new Date(Date.now() + 90000)}});
      if (claim.modifiedCount) {
        try {
          const cancelUrl = new URL('/reservas/cancelar', request.nextUrl.origin);
          cancelUrl.search = new URLSearchParams({id, token:cancelToken}).toString();
          await mail(id, order.items, order.contact ?? contact, cancelUrl.href);
        } catch (error) {
          console.error('Falló el correo de reserva:', error.code ?? error.name);
          await orders.updateOne({_id:id}, {$unset:{mailClaimedUntil:1}});
          return json({error:'El stock quedó reservado. Volvé a tocar Reservar para reintentar el correo.',
            products: await catalog(db)}, 502);
        }
        await orders.updateOne({_id:id}, {$set:{mailSentAt:new Date()}, $unset:{mailClaimedUntil:1}});
      } else {
        const current = await orders.findOne({_id:id});
        if (!current?.mailSentAt) {
          return json({error:'El aviso se está procesando. Probá de nuevo en unos segundos.'}, 503);
        }
      }
    }

    return json({products:await catalog(db), expires:order.expiresAt.getTime()});
  } catch (error) {
    console.error('Falló la confirmación de la reserva:', error.code ?? error.name);
    return json({error:'No pudimos confirmar la solicitud. Volvé a intentar.'}, 503);
  }
}
