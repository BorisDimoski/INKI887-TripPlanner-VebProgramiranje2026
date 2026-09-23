import nodemailer from 'nodemailer';
export function mailOptions(user) {
  return {
    from: process.env.SMTP_FROM,
    to: user.email,
    subject: 'Добредојде во Патека!',
    text: `Здраво ${user.name},\n\nТвојата сметка на Патека е успешно создадена. Сега можеш да планираш патувања, да додаваш места и да ги споделуваш со заедницата.\n\nСреќен пат!\nТимот на Патека`,
  };
}
export async function sendWelcome(user) {
  if (process.env.SMTP_ENABLED !== 'true') return;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 5000,
    socketTimeout: 5000,
  });
  await transport.sendMail(mailOptions(user));
}
