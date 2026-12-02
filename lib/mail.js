import nodemailer from 'nodemailer';

const money = new Intl.NumberFormat('es-AR', {style:'currency', currency:'ARS'});

export function reservationMailer() {
  const {GMAIL_USER: user, GMAIL_APP_PASSWORD: password, RESERVATION_EMAIL_TO: to} = process.env;
  if (!user || !password || !to) return null;
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: {user, pass: password.replace(/\s/g, '')},
    connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 12000
  });

  return async (id, items) => {
    const lines = items.map(({name, quantity, price}) =>
      quantity + ' × ' + name + ' · ' + money.format(quantity * price));
    const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
    await transport.sendMail({
      from: {name:'Bishú', address:user},
      to,
      messageId: '<reserva-' + id + '@' + user.split('@')[1] + '>',
      subject: 'Reserva Bishú',
      text: ['Nueva reserva de Bishú', 'Referencia: ' + id, '', ...lines, '',
        'Total: ' + money.format(total), 'El stock queda reservado por 15 minutos.'].join('\n')
    });
  };
}
