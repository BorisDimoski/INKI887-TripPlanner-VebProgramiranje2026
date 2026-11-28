import nodemailer from 'nodemailer';
import { config } from '../config.js';
// Се составува поздравна порака со името на регистрираниот корисник.
export function mailOptions(user) {
  return {
    from: process.env.SMTP_FROM,
    to: user.email,
    subject: 'Добредојде во Патека!',
    text: `Здраво ${user.name},\n\nТвојата сметка на Патека е успешно создадена. Сега можеш да планираш патувања, да додаваш места и да ги споделуваш со заедницата.\n\nСреќен пат!\nТимот на Патека`,
  };
}
// Доменот се зема од серверската конфигурација. Токенот по # е достапен само на клиентската страница.
export function resetMailOptions(user, token) {
  const url = new URL('/reset-password', config.origin);
  url.hash = new URLSearchParams({ token }).toString();
  return {
    from: process.env.SMTP_FROM,
    to: user.email,
    subject: 'Обновување на лозинката на Патека',
    text: `Здраво ${user.name},\n\nЗа да изберете нова лозинка, отворете го линкот во следните ${config.resetLifetimeMinutes} минути:\n${url.href}\n\nАко не побаравте промена на лозинката, можете да ја занемарите пораката.\n\nТимот на Патека`,
  };
}
// Поздравната порака и линкот за нова лозинка ги користат истите SMTP-поставки.
async function deliver(options) {
  if (process.env.SMTP_ENABLED !== 'true') return;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 5000,
    socketTimeout: 5000,
  });
  await transport.sendMail(options);
}
export function sendWelcome(user) {
  return deliver(mailOptions(user));
}
export async function sendPasswordReset(user, token) {
  await deliver(resetMailOptions(user, token));
}
