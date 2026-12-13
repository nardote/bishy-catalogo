const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat('es-AR', {style:'currency', currency:'ARS', maximumFractionDigits:0});
const categories = ['Todos', 'Collares', 'Llaveros', 'Aros', 'Pulseras', 'Anillos', 'Otros'];
let products = [];
let category = 'Todos';
let busy = false;
let catalogRead;
let messageTimer;
const draftKey = 'bishu-seleccion';
let draft = {};
let reservationId;

try {
  const saved = JSON.parse(localStorage.getItem(draftKey));
  draft = Object.fromEntries(Object.entries(saved?.draft ?? {}).filter(([, quantity]) =>
    Number.isSafeInteger(quantity) && quantity > 0));
  reservationId = typeof saved?.reservationId === 'string' ? saved.reservationId : undefined;
} catch {
  // La selección sigue funcionando si el navegador restringe el almacenamiento.
}

function rememberSelection() {
  try {
    localStorage.setItem(draftKey, JSON.stringify({draft, reservationId}));
  } catch {}
}

const activeSelection = () => products.filter(item => Object.hasOwn(draft, item.id))
  .map(item => ({...item, quantity:draft[item.id]}));

const cart = byId('carrito');
const cartDetail = byId('cart-detail');
let cartAnimation;
let cartClosing = false;

function setCartDetails(open) {
  cartDetail.hidden = !open;
  byId('cart-overlay').hidden = !open;
  cart.classList.toggle('cart-expanded', open);
  byId('catalog-main').inert = open;
  byId('view-cart').setAttribute('aria-expanded', open);
  byId('view-cart').textContent = open ? 'Ocultar' : 'Ver todos';
}

function showCartDetails(open) {
  const expanded = !cartDetail.hidden;
  if (open === expanded || cartClosing) return;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const currentTransform = cartAnimation ? getComputedStyle(cart).transform : null;
  cartAnimation?.cancel();
  cartAnimation = undefined;
  if (reduceMotion) {
    setCartDetails(open);
    return;
  }

  if (open) setCartDetails(true);
  const travel = `translate3d(0, ${cartDetail.getBoundingClientRect().height}px, 0)`;
  const rest = 'translate3d(0, 0, 0)';
  cartClosing = !open;
  cartAnimation = cart.animate(
    [{transform: currentTransform ?? (open ? travel : rest)}, {transform: open ? rest : travel}],
    {duration: 300, easing: open ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'cubic-bezier(0.55, 0, 1, 0.45)', fill:'both'}
  );
  const animation = cartAnimation;
  animation.finished.then(() => {
    if (!open) setCartDetails(false);
    cartClosing = false;
    cartAnimation = undefined;
    animation.cancel();
  }, () => {});
}

function dismissCartDetails() {
  showCartDetails(false);
  byId('view-cart').focus({preventScroll:true});
}

byId('view-cart').onclick = () => showCartDetails(cartDetail.hidden);
byId('cart-overlay').onclick = dismissCartDetails;
cart.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !cartDetail.hidden) dismissCartDetails();
});
byId('remove-single').onclick = () => {
  const [item] = activeSelection();
  if (item) changeQuantity(item, 0);
};

const contactDialog = byId('contact-dialog');
const contactForm = byId('contact-form');
const contactError = byId('contact-error');
const contactSubmit = byId('contact-submit');
const contactCancel = byId('contact-cancel');

byId('reserve').onclick = () => {
  contactError.hidden = true;
  contactDialog.showModal();
};
contactCancel.onclick = () => contactDialog.close();
contactDialog.addEventListener('cancel', event => {
  if (busy) event.preventDefault();
});

contactForm.onsubmit = async event => {
  event.preventDefault();
  const selection = activeSelection();
  if (busy || !selection.length) return;
  const fields = new FormData(contactForm);
  const contact = {name:fields.get('name').trim(), phone:fields.get('phone').trim()};
  contactError.hidden = true;
  contactSubmit.disabled = true;
  contactCancel.disabled = true;
  busy = true;
  catalogRead?.abort();
  reservationId ??= crypto.randomUUID();
  rememberSelection();
  render();
  try {
    const response = await fetch('/api/catalogo', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'reserve', id:reservationId, contact,
        items:selection.map(({id, quantity}) => ({id, quantity}))})
    });
    const data = await response.json();
    if (!response.ok) {
      if (data.products) products = data.products;
      if (response.status === 409 || response.status === 410) {
        reservationId = undefined;
        rememberSelection();
      }
      throw new Error(data.error);
    }
    products = data.products;
    draft = {};
    reservationId = undefined;
    rememberSelection();
    contactDialog.close();
    contactForm.reset();
    byId('reservation-success').showModal();
  } catch (error) {
    contactError.textContent = error.message || 'No pudimos confirmar la reserva. Probá de nuevo.';
    contactError.hidden = false;
  } finally {
    contactSubmit.disabled = false;
    contactCancel.disabled = false;
    busy = false;
    render();
  }
};

function node(tag, label, className) {
  const element = document.createElement(tag);
  if (label) element.textContent = label;
  if (className) element.className = className;
  return element;
}

function message(value) {
  clearTimeout(messageTimer);
  byId('status').textContent = value;
  if (value) messageTimer = setTimeout(() => message(''), 5500);
}

function renderFilters() {
  byId('filters').replaceChildren(...categories.map(name => {
    const button = node('button', name);
    button.setAttribute('aria-pressed', name === category);
    button.onclick = () => {
      category = name;
      render();
      Array.from(byId('filters').children).find(item => item.textContent === name).focus();
    };
    return button;
  }));
}

function photoCategory(item) {
  if (item.category === 'Otros') return item.id === 'anillos' ? 'anillos' : 'conjuntos';
  return item.category.toLowerCase();
}

function discardButton(item, label) {
  const button = node('button', '', 'discard');
  button.setAttribute('aria-label', label);
  button.disabled = busy;
  button.onclick = () => changeQuantity(item, 0);
  const icon = node('span', '', 'trash');
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);
  return button;
}

function render() {
  renderFilters();
  const visible = products.filter(item => category === 'Todos' || item.category === category);
  byId('products').replaceChildren(...visible.map(item => {
    const row = node('article', '', 'product');
    const summary = node('div', '', 'product-summary');
    summary.append(node('h3', item.name), node('p', money.format(item.price), 'price'));
    const imageCategory = photoCategory(item);
    const image = node('div', '', 'product-image product-photo ' + imageCategory);
    if (item.imagen) {
      const photo = node('img', '', 'product-photo-file');
      photo.alt = item.name;
      photo.loading = 'lazy';
      photo.addEventListener('error', () => photo.remove(), {once:true});
      photo.src = item.imagen;
      image.append(photo);
    }
    row.append(summary, image);
    const quantity = draft[item.id] ?? 0;
    if (quantity > 0 && item.available <= 1) {
      const remove = discardButton(item, 'Quitar de mi selección: ' + item.name);
      remove.id = 'remove-' + item.id;
      row.append(remove);
    } else if (quantity > 0) {
      const controls = node('div', '', 'quantity-controls');
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', 'Unidades de ' + item.name);

      const decrement = node('button', '−');
      decrement.id = 'decrease-' + item.id;
      decrement.setAttribute('aria-label', 'Quitar una unidad');
      decrement.disabled = busy;
      decrement.onclick = () => changeQuantity(item, quantity - 1, decrement.id);

      const amount = node('output', String(quantity));
      amount.setAttribute('aria-label', 'Unidades seleccionadas');

      const increment = node('button', '+');
      increment.id = 'increase-' + item.id;
      increment.setAttribute('aria-label', 'Agregar una unidad');
      increment.disabled = busy || quantity >= item.available;
      increment.onclick = () => changeQuantity(item, quantity + 1, increment.id);

      const discard = discardButton(item, 'Descartar selección de ' + item.name);
      controls.append(decrement, amount, increment, discard);
      row.append(controls);
    } else {
      const button = node('button', 'Lo quiero', 'primary');
      button.id = 'buy-' + item.id;
      button.setAttribute('aria-label', 'Lo quiero: ' + item.name);
      button.disabled = busy || !item.available;
      button.onclick = () => changeQuantity(item, 1, (item.available > 1 ? 'increase-' : 'remove-') + item.id);
      row.append(button);
    }
    return row;
  }));

  renderCart();
}

function renderCart() {
  const selection = activeSelection();
  const total = selection.reduce((sum, item) => sum + item.quantity * item.price, 0);
  byId('cart-summary').textContent = selection.length === 1
    ? selection[0].name + ' · ' + selection[0].quantity + (selection[0].quantity === 1 ? ' unidad' : ' unidades')
    : selection.length ? selection.length + ' productos' : 'Sin productos';
  byId('view-cart').hidden = selection.length < 2;
  byId('remove-single').hidden = selection.length !== 1;
  const pending = selection.some(item => item.stockPending);
  byId('reserve').disabled = busy || !selection.length || pending;
  byId('reserve').textContent = pending ? 'Reservas en pausa' : 'Reservar';
  byId('remove-single').disabled = busy;
  if (selection.length < 2) showCartDetails(false);
  byId('cart-items').replaceChildren(...selection.map(item => {
    const line = node('li');
    const details = node('div', '', 'line-detail');
    const remove = node('button', 'Quitar');
    remove.setAttribute('aria-label', 'Quitar ' + item.name);
    remove.disabled = busy;
    remove.onclick = () => changeQuantity(item, 0);
    details.append(node('span', item.quantity + ' × ' + money.format(item.price)), remove);
    const thumbnail = node('div', '', 'cart-thumbnail product-photo ' + photoCategory(item));
    thumbnail.setAttribute('aria-hidden', 'true');
    const info = node('div', '', 'cart-item-info');
    info.append(node('strong', item.name), details);
    line.append(thumbnail, info);
    return line;
  }));
  byId('total').hidden = !selection.length;
  byId('total').textContent = 'Total ' + money.format(total);
}

function changeQuantity(item, quantity, focusId) {
  if (busy || (quantity > (draft[item.id] ?? 0) && quantity > item.available)) return;
  if (quantity) draft[item.id] = quantity;
  else delete draft[item.id];
  reservationId = undefined;
  rememberSelection();
  render();
  const targets = [focusId, 'decrease-' + item.id, 'buy-' + item.id, 'reserve'];
  targets.map(id => id && byId(id)).find(button => button && !button.disabled)?.focus({preventScroll:true});
}

async function load() {
  if (busy || catalogRead) return;
  const controller = new AbortController();
  catalogRead = controller;
  try {
    const response = await fetch('/api/catalogo', {signal: controller.signal});
    if (!response.ok) throw new Error('No pudimos cargar el catálogo.');
    const data = await response.json();
    if (controller.signal.aborted) return;
    if (JSON.stringify(data) !== JSON.stringify(products)) {
      products = data;
      render();
    }
  } catch (error) {
    if (!controller.signal.aborted) message(error.message);
  } finally {
    catalogRead = undefined;
  }
}

const masthead = byId('masthead');
function resizeMasthead() {
  if (window.scrollY > 64) masthead.classList.add('compact');
  else if (window.scrollY < 8) masthead.classList.remove('compact');
}
window.addEventListener('scroll', resizeMasthead, {passive:true});
window.addEventListener('pageshow', resizeMasthead);
resizeMasthead();

byId('products').textContent = 'Cargando productos…';
load();
setInterval(load, 5000);
