const money = new Intl.NumberFormat('es-AR', {style:'currency', currency:'ARS'});

export function reservationMailer() {
  const {RESEND_API_KEY: key, RESERVATION_EMAIL_FROM: from, RESERVATION_EMAIL_TO: to} = process.env;
  if (!key || !from || !to) return null;

  return async (id, items) => {
    const lines = items.map(({name, quantity, price}) =>
      quantity + ' × ' + name + ' · ' + money.format(quantity * price));
    const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'bishu-reserva/' + id
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Reserva Bishú',
        text: ['Nueva reserva de Bishú', 'Referencia: ' + id, '', ...lines, '',
          'Total: ' + money.format(total)].join('\n')
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw Object.assign(new Error('Falló la API de correo.'), {code:'RESEND_HTTP_' + response.status});
    }
    await response.body?.cancel();
  };
}
