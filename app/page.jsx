import Image from 'next/image';
import Script from 'next/script';

export default function Catalogo() {
  return (
    <>
      <header className="masthead" id="masthead">
        <div className="shell">
          <h1><Image className="masthead-butterfly" src="/imagenes/mariposa-bishu.webp" alt="" width={1599} height={1280} sizes="64px" loading="eager" /> Bishú</h1>
        </div>
      </header>
      <main className="shell" id="catalog-main">
        <p className="catalog-description">Joyería y accesorios</p>
        <section aria-label="Productos">
          <nav id="filters" aria-label="Categorías"></nav>
          <div id="products"></div>
        </section>
        <p id="status" role="status" className="status"></p>
      </main>
      <div id="cart-overlay" aria-hidden="true" hidden />
      <footer id="carrito" aria-labelledby="cart-title">
        <div className="shell">
          <section id="cart-detail" aria-label="Productos seleccionados" hidden>
            <ul id="cart-items"></ul>
          </section>
          <div className="cart-bar">
            <div className="cart-summary">
              <h2 id="cart-title">Tu selección</h2>
              <p id="cart-summary" aria-live="polite">Sin productos</p>
              <p id="total" hidden></p>
            </div>
            <div className="cart-actions">
              <button id="remove-single" hidden>Quitar</button>
              <button id="view-cart" aria-controls="cart-detail" aria-expanded="false" hidden>Ver todos</button>
              <button id="reserve" className="primary" disabled>Reservar</button>
            </div>
          </div>
        </div>
      </footer>
      <dialog id="contact-dialog" aria-labelledby="contact-title" aria-describedby="contact-help">
        <form id="contact-form">
          <h2 id="contact-title">Confirmá tu reserva</h2>
          <p id="contact-help">Con estos datos nos contactamos con vos para concretar la entrega.</p>
          <label>Nombre<input name="name" autoComplete="name" required maxLength={100} /></label>
          <label>Teléfono<input name="phone" type="tel" autoComplete="tel" required maxLength={40} /></label>
          <p id="contact-error" role="alert" hidden></p>
          <div className="contact-actions">
            <button id="contact-cancel" type="button">Cancelar</button>
            <button id="contact-submit" type="submit" className="primary">Reservar</button>
          </div>
        </form>
      </dialog>
      <dialog id="reservation-success" aria-labelledby="reservation-success-text">
        <p id="reservation-success-text">Tu reserva ya fue realizada, pronto nos contactaremos.</p>
        <form method="dialog" className="contact-actions">
          <button className="primary">Cerrar</button>
        </form>
      </dialog>
      <Script src="/catalogo.js" strategy="afterInteractive" />
    </>
  );
}
