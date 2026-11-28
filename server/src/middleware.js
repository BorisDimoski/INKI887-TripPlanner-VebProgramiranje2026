import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from './config.js';
import { User, Trip } from './models.js';
import { fail } from './validation.js';

// Со валиден токен се вчитува тековната сметка за промените на улогата веднаш да важат.
export async function authenticate(req, res, next) {
  const header = req.get('Authorization');
  if (!header) return next();
  try {
    const payload = jwt.verify(header.replace(/^Bearer /, ''), config.secret, {
      algorithms: ['HS256'],
    });
    // Старите JWT и сметки без верзија започнуваат од нула. Обновувањето на лозинката ја зголемува верзијата.
    const version = payload.sv ?? 0;
    req.user = await User.findOne({
      _id: payload.sub,
      sessionVersion: version === 0 ? { $in: [0, null] } : version,
    });
    if (!req.user) throw new Error();
    next();
  } catch {
    next(fail(401, 'Сесијата е истечена. Најавете се повторно.'));
  }
}
export function requireUser(req, res, next) {
  next(req.user ? undefined : fail(401, 'Потребна е најава.'));
}
export function requireAdmin(req, res, next) {
  next(req.user?.role === 'admin' ? undefined : fail(403, 'Само администраторот има пристап.'));
}
// Сопственикот и администраторот имаат право да го уредуваат планот.
export const canEdit = (user, trip) =>
  user && (user.role === 'admin' || String(trip.owner._id || trip.owner) === String(user._id));
// Проверува и видливост за приватните патувања да останат скриени при директно отворање адреса.
export async function loadTrip(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.tripId)) throw fail(400, 'Невалиден идентификатор.');
  req.trip = await Trip.findById(req.params.tripId).populate('owner', 'name surname hasAvatar');
  if (!req.trip || (req.trip.visibility !== 'public' && !canEdit(req.user, req.trip)))
    throw fail(404, 'Патувањето не е пронајдено.');
  next();
}
export function requireOwner(req, res, next) {
  next(canEdit(req.user, req.trip) ? undefined : fail(403, 'Немате дозвола за оваа промена.'));
}
// Грешките од моделите и контролерите се претвораат во HTTP статус и порака за клиентот.
export function errorHandler(err, req, res, next) {
  if (err.code === 11000)
    return res.status(409).json({ message: 'Веќе постои корисник со оваа е-пошта.' });
  if (
    err.name === 'ValidationError' ||
    err.name === 'CastError' ||
    err.type === 'entity.parse.failed'
  )
    return res.status(400).json({ message: 'Невалидни податоци во барањето.' });
  const status = err.status || 500;
  if (status >= 500) console.error(err.message);
  res
    .status(status)
    .json({
      message:
        status >= 500 ? 'Услугата моментално не е достапна. Обидете се повторно.' : err.message,
    });
}
