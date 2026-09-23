import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models.js';
import { config } from '../config.js';
import { fail } from '../validation.js';
import { sendWelcome } from '../services/mail.js';
const session = (user) => ({
  token: jwt.sign({}, config.secret, { subject: String(user._id), expiresIn: '8h' }),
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
  // Email is optional: an SMTP outage must not undo a valid registration.
  sendWelcome(user).catch(() =>
    console.warn('Поздравната е-пошта не е испратена. Проверете ги SMTP поставките.'),
  );
  res.status(201).json(session(user));
}
export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password, user.password)))
    throw fail(401, 'Неточна е-пошта или лозинка.');
  res.json(session(user));
}
