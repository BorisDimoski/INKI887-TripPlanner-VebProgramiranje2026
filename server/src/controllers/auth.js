import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes, createHash } from 'node:crypto';
import { User } from '../models.js';
import { config } from '../config.js';
import { fail } from '../validation.js';
import { sendWelcome, sendPasswordReset } from '../services/mail.js';
// JWT го носи идентификаторот на корисникот во полето sub. Моменталната улога се чита од базата при следното барање.
const session = (user) => ({
  token: jwt.sign({ sv: user.sessionVersion ?? 0 }, config.secret, {
    subject: String(user._id),
    expiresIn: '8h',
  }),
  user: {
    _id: user._id,
    name: user.name,
    surname: user.surname,
    email: user.email,
    role: user.role,
  },
});
export async function register(req, res) {
  const user = await User.create({
    ...req.body,
    password: await bcrypt.hash(req.body.password, 12),
    role: 'user',
  });
  // Регистрацијата останува успешна и ако SMTP-серверот е недостапен при испраќањето на пораката за добредојде.
  sendWelcome(user).catch(() =>
    console.warn('Поздравната е-пошта не е испратена. Проверете ги SMTP поставките.'),
  );
  res.status(201).json(session(user));
}
// Хешот се чита само за споредба со внесената лозинка.
export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password +sessionVersion');
  if (!user || !(await bcrypt.compare(req.body.password, user.password)))
    throw fail(401, 'Неточна е-пошта или лозинка.');
  res.json(session(user));
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export async function forgotPassword(req, res) {
  const token = randomBytes(32).toString('hex');
  const user = await User.findOneAndUpdate(
    { email: req.body.email },
    {
      $set: {
        resetTokenHash: hashToken(token),
        resetExpiresAt: new Date(Date.now() + config.resetLifetimeMinutes * 60000),
      },
    },
    { projection: { name: 1, email: 1 } },
  );
  // Само постојна сметка добива порака. Одговорот е ист за сите адреси и не го чека SMTP-серверот.
  if (user) {
    sendPasswordReset(user, token).catch(() =>
      console.warn('Е-поштата за обновување на лозинката не е испратена. Проверете ги SMTP поставките.'),
    );
  }
  res.json({
    message: 'Ако постои сметка со оваа е-пошта, ќе добиете линк за обновување на лозинката.',
  });
}

export async function resetPassword(req, res) {
  const resetTokenHash = hashToken(req.body.token);
  const invalidLink = () => fail(400, 'Линкот е неважечки или истечен. Побарајте нов линк.');
  // Проверката пред bcrypt избегнува хеширање на лозинката за непостоечки или истечен линк.
  const active = await User.exists({ resetTokenHash, resetExpiresAt: { $gt: new Date() } });
  if (!active) throw invalidLink();
  const password = await bcrypt.hash(req.body.password, 12);
  // MongoDB во еден запис ја менува лозинката, ги одјавува старите сесии и го троши сѐ уште важечкиот линк.
  const result = await User.updateOne(
    { resetTokenHash, resetExpiresAt: { $gt: new Date() } },
    {
      $set: { password },
      $unset: { resetTokenHash: 1, resetExpiresAt: 1 },
      $inc: { sessionVersion: 1 },
    },
  );
  if (!result.modifiedCount) throw invalidLink();
  res.json({ message: 'Лозинката е променета. Најавете се со новата лозинка.' });
}
