# Bishú en Vercel

Next.js sirve el catálogo y confirma reservas de 15 minutos en MongoDB. La función de Vercel envía los productos, cantidades y total a través de Resend.

## Configuración

- Usá MongoDB Atlas o un clúster con soporte para transacciones. Configurá `MONGODB_URI` con una conexión con permisos de lectura y escritura sobre la base de Bishú. `MONGODB_DB` vale `bishu` por defecto.
- Al conectar, se crean los productos faltantes desde `lib/products.js`. Editá las existencias de demostración en el campo `stock` de la colección `products`. Los pedidos se guardan en `orders`.
- Conectá Resend en Vercel Marketplace y configurá `RESEND_API_KEY`, `RESERVATION_EMAIL_FROM` con un remitente verificado y `RESERVATION_EMAIL_TO` con el destinatario.
- Para desarrollo local copiá `.env.example` a `.env.local`, completá las variables y ejecutá `pnpm install --frozen-lockfile` y `pnpm dev`. Validá producción con `pnpm build`.
- Vercel despliega desde la rama `main` de `nardote/bishy-catalogo`. Volvé a desplegar después de cambiar variables.

Si MongoDB está desconectado, se muestran las tarjetas del catálogo y se pausan las reservas.
