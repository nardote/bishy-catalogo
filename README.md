# Bishú en Vercel

Next.js sirve el catálogo y confirma reservas de 15 minutos en MongoDB. La función de Vercel envía los productos, cantidades y total por Gmail SMTP.

## Configuración

- Usá MongoDB Atlas o un clúster con soporte para transacciones. Configurá `MONGODB_URI` con una conexión con permisos de lectura y escritura sobre la base de Bishú. `MONGODB_DB` vale `bishu` por defecto.
- Al conectar, MongoDB actualiza la colección `products` por SKU a partir de la copia de la pestaña [Carga catálogo (2 planillas)](https://docs.google.com/spreadsheets/d/1Z2vQuAaaaNz2D6NKWqEZd0Fe4m4oLv0Eb9GVm77J_GY/edit?gid=1985899201#gid=1985899201) de `lib/products.js`. Actualizá esa copia y desplegá para incorporar cambios de la planilla. Las fotos asociadas por SKU se sirven desde `public/imagenes/productos`. Los pedidos se guardan en `orders` y las reservas activas descuentan unidades del stock de la planilla.
- Configurá `GMAIL_USER`, `GMAIL_APP_PASSWORD` con una contraseña de aplicación de Google y `RESERVATION_EMAIL_TO` con el destinatario.
- Para desarrollo local copiá `.env.example` a `.env.local`, completá las variables y ejecutá `pnpm install --frozen-lockfile` y `pnpm dev`. Validá producción con `pnpm build`.
- Vercel despliega desde la rama `main` de `nardote/bishy-catalogo`. Volvé a desplegar después de cambiar variables.

Si MongoDB está desconectado, se muestran las tarjetas del catálogo y se pausan las reservas.
