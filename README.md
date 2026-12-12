# Bishú en Vercel

Catálogo Next.js con reservas de stock en PostgreSQL y avisos de reserva por la API de Resend desde una función de Vercel. El catálogo conserva los productos, precios, ilustraciones e inventario de demostración de la versión anterior. Las reservas nuevas se guardan en PostgreSQL y vencen a los 15 minutos. El botón **Reservar** confirma el stock y envía el aviso desde el servidor.

## Configuración

1. Creá una base de datos PostgreSQL (por ejemplo, Neon desde Vercel Marketplace) y configurá `DATABASE_URL` con su URL de conexión con TLS.
2. Conectá [Resend en Vercel Marketplace](https://vercel.com/marketplace/resend) para configurar `RESEND_API_KEY`. En Resend verificá el dominio remitente. Configurá `RESERVATION_EMAIL_FROM` con una dirección de ese dominio y `RESERVATION_EMAIL_TO` con el Gmail de Daniela. Para el entorno local, copiá `.env.example` a `.env.local` y completá las variables.
3. Instalá las dependencias con `pnpm install --frozen-lockfile` y ejecutá `pnpm db:setup` una vez para inicializar la base. También podés ejecutar `db/schema.sql` en la consola SQL del proveedor.
4. En Vercel importá `nardote/bishy-catalogo`, elegí **Next.js** y usá la raíz del repositorio. Configurá las mismas variables de entorno para Production. Para Preview, usá valores y una base separados si necesitás probar reservas.
5. La rama de producción es `main`. Vercel vuelve a desplegar al recibir un push en esa rama cuando el proyecto está vinculado a GitHub.

Para correr localmente, ejecutá `pnpm dev`. Para validar el build de producción, ejecutá `pnpm build`.

Editá el stock por producto en `lib/products.js` antes de recibir reservas reales. Las reservas que ya existan en el sitio anterior residen en su propia base.
