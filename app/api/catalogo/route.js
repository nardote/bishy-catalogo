import {randomUUID} from 'node:crypto';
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
  if (process.env.DATABASE_URL) {
    try {
      return json(await catalog(database()), 200, headers);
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

  try {
    const mail = reservationMailer();
    if (!mail) return json({error:'El correo de reservas todavía no está configurado.'}, 503);
    const db = database();
    const {status, order} = await reserve(db, id, cart, items);
    if (!order) return json({
      error: status === 410 ? 'La reserva venció. Revisá la selección y volvé a reservar.'
        : 'Cambió la disponibilidad. Revisá las cantidades antes de reservar.',
      products: await catalog(db)
    }, status);

    if (!order.mail_sent_at) {
      const claim = await db.query(`
        UPDATE bishu_orders SET mail_claimed_until = NOW() + INTERVAL '90 seconds'
        WHERE id = $1 AND mail_sent_at IS NULL
          AND (mail_claimed_until IS NULL OR mail_claimed_until <= NOW())
      `, [id]);
      if (claim.rowCount) {
        try {
          await mail(id, order.items);
        } catch (error) {
          console.error('Falló el correo de reserva:', error.code ?? error.name);
          await db.query('UPDATE bishu_orders SET mail_claimed_until = NULL WHERE id = $1', [id]);
          return json({error:'El stock quedó reservado. Volvé a tocar Reservar para reintentar el correo.',
            products: await catalog(db)}, 502);
        }
        await db.query('UPDATE bishu_orders SET mail_sent_at = NOW(), mail_claimed_until = NULL WHERE id = $1', [id]);
      } else {
        const {rows:[current]} = await db.query('SELECT mail_sent_at FROM bishu_orders WHERE id = $1', [id]);
        if (!current?.mail_sent_at) {
          return json({error:'El aviso se está procesando. Probá de nuevo en unos segundos.'}, 503);
        }
      }
    }

    return json({products:await catalog(db), expires:order.expires_at.getTime()});
  } catch (error) {
    console.error('Falló la confirmación de la reserva:', error.code ?? error.name);
    return json({error:'No pudimos confirmar la solicitud. Volvé a intentar.'}, 503);
  }
}
