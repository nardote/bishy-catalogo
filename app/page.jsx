import Script from 'next/script';

export default function Catalogo() {
  return (
    <>
      <header className="masthead" id="masthead"><div className="shell"><h1>Bishú</h1></div></header>
      <main className="shell">
        <p className="catalog-description">Joyería y accesorios</p>
        <section aria-label="Productos">
          <nav id="filters" aria-label="Categorías"></nav>
          <div id="products"></div>
        </section>
        <p id="status" role="status" className="status"></p>
      </main>
      <footer id="carrito" aria-labelledby="cart-title">
        <div className="shell">
          <section id="cart-detail" aria-label="Productos seleccionados" hidden>
            <ul id="cart-items"></ul>
            <p id="total"></p>
          </section>
          <div className="cart-bar">
            <div className="cart-summary">
              <h2 id="cart-title">Tu selección</h2>
              <p id="cart-summary" aria-live="polite">Sin productos</p>
              <p id="cart-note" hidden></p>
            </div>
            <div className="cart-actions">
              <button id="remove-single" hidden>Quitar</button>
              <button id="view-cart" aria-controls="cart-detail" aria-expanded="false" hidden>Ver todos</button>
              <button id="reserve" className="primary" disabled>Reservar</button>
            </div>
          </div>
        </div>
      </footer>
      <Script src="/catalogo.js" strategy="afterInteractive" />
    </>
  );
}
