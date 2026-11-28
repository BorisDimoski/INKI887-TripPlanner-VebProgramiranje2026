import { photoRouter } from './photos.js';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { timingSafeEqual } from 'node:crypto';
import { authenticate, requireUser, requireAdmin, loadTrip, requireOwner } from './middleware.js';
import { validate, fail } from './validation.js';
import * as auth from './controllers/auth.js';
import * as trips from './controllers/trips.js';
import * as admin from './controllers/admin.js';
import { weather } from './controllers/weather.js';
import { clearDatabase, seedDatabase } from './seed-data.js';
import { config } from './config.js';
export const router = Router();
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: 'Премногу обиди. Обидете се повторно за 15 минути.' },
});
// Посебните ограничувања за е-пошта и проверка на линк не ги трошат обидите за нормална најава.
const recoveryLimit = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    message: { message: 'Премногу обиди. Обидете се повторно за 15 минути.' },
  });

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Регистрација на корисник со почетна улога user
 *     tags: [Најава и регистрација]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Register'
 *     responses:
 *       '201': {description: JWT и податоци за корисникот}
 *       '400': {description: Невалиден внес}
 *       '409': {description: Веќе постои сметка со оваа адреса за е-пошта}
 * /auth/login:
 *   post:
 *     summary: Најава
 *     tags: [Најава и регистрација]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Login'
 *     responses:
 *       '200': {description: JWT и податоци за корисникот}
 *       '401': {description: Неточни податоци за најава}
 * /auth/forgot-password:
 *   post:
 *     summary: Испраќа еднократен линк до е-поштата на регистрирана сметка
 *     tags: [Најава и регистрација]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ForgotPassword'}
 *     responses:
 *       '200': {description: Иста порака за сите валидни адреси}
 *       '400': {description: Невалидна адреса за е-пошта}
 *       '429': {description: Премногу барања}
 * /auth/reset-password:
 *   post:
 *     summary: Нова лозинка со последниот еднократен линк (важи 30 минути)
 *     tags: [Најава и регистрација]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/ResetPassword'}
 *     responses:
 *       '200': {description: Лозинката е променета и старите сесии се завршени}
 *       '400': {description: Невалиден внес или неважечки линк}
 *       '429': {description: Премногу обиди}
 * /auth/me:
 *   get:
 *     summary: Податоци за најавениот корисник
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Кориснички профил}
 *       '401': {description: Потребна е најава}
 */
router.post(
  '/auth/forgot-password', recoveryLimit(6), validate('forgotPassword'), auth.forgotPassword,
);
router.post(
  '/auth/reset-password', recoveryLimit(15), validate('resetPassword'), auth.resetPassword,
);
router.use(authenticate);
router.use(photoRouter);
router.post('/auth/register', loginLimit, validate('register'), auth.register);
router.post('/auth/login', loginLimit, validate('login'), auth.login);
router.get('/auth/me', requireUser, (req, res) => res.json(req.user));

/**
 * @openapi
 * /trips:
 *   get:
 *     summary: Преглед на достапните патувања (до 200 резултати)
 *     tags: [Патувања]
 *     parameters:
 *       - {in: query, name: q, schema: {type: string}, description: Наслов или дестинација}
 *       - {in: query, name: mine, schema: {type: boolean}}
 *     responses:
 *       '200': {description: Список на патувања}
 *   post:
 *     summary: Создавање патување
 *     tags: [Патувања]
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/TripInput'}
 *     responses:
 *       '201': {description: Патувањето е создадено}
 *       '400': {description: Невалиден внес}
 * /trips/{tripId}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   get:
 *     summary: Преглед на патувањето со активности, трошоци и коментари
 *     tags: [Патувања]
 *     responses:
 *       '200': {description: Детали за патувањето}
 *       '404': {description: Патувањето не постои или е недостапно}
 *   put:
 *     summary: Уредување патување (сопственик или администратор)
 *     tags: [Патувања]
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/TripInput'}
 *     responses:
 *       '200': {description: Записот е ажуриран}
 *       '403': {description: Пристапот е одбиен}
 *   delete:
 *     summary: Бришење на патувањето и поврзаните записи (сопственик или администратор)
 *     tags: [Патувања]
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 *       '403': {description: Пристапот е одбиен}
 */
router.get('/trips', trips.list);
router.post('/trips', requireUser, validate('trip'), trips.create);
router.get('/trips/:tripId', loadTrip, trips.detail);
router.put('/trips/:tripId', requireUser, loadTrip, requireOwner, validate('trip'), trips.update);
router.delete('/trips/:tripId', requireUser, loadTrip, requireOwner, trips.remove);
router.put('/trips/:tripId/ratings', requireUser, loadTrip, validate('rating'), trips.rate);
router.delete('/trips/:tripId/ratings/:id', requireUser, loadTrip, trips.deleteRating);

// Циклусот ги создава рутите за трите вида записи. Кај коментарите контролерот ги проверува дозволите според авторот и сопственикот на патувањето.
for (const [plural, singular] of [
  ['activities', 'activity'],
  ['expenses', 'expense'],
  ['comments', 'comment'],
]) {
  const guards = [requireUser, loadTrip, ...(plural === 'comments' ? [] : [requireOwner])];
  router.post(`/trips/:tripId/${plural}`, ...guards, validate(singular), trips.saveChild(plural));
  router.put(
    `/trips/:tripId/${plural}/:id`,
    ...guards,
    validate(singular),
    trips.saveChild(plural, true),
  );
  router.delete(`/trips/:tripId/${plural}/:id`, ...guards, trips.deleteChild(plural));
}
/**
 * @openapi
 * /weather:
 *   get:
 *     summary: Прогноза од Open-Meteo за следните седум дена, независно од датумите на патувањето
 *     tags: [Временска прогноза]
 *     parameters:
 *       - {in: query, name: city, required: true, schema: {type: string}, example: Ohrid}
 *     responses:
 *       '200': {description: Пронајдено место и прогноза по денови}
 *       '404': {description: Градот не е пронајден}
 *       '502': {description: Услугата за временска прогноза е недостапна}
 * /admin/users:
 *   get:
 *     summary: Преглед на корисници (само за администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Список на корисници без хешираните лозинки}
 * /admin/users/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Промена на името и улогата на корисникот (само за администратор)
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, surname, role]
 *             properties:
 *               name: {type: string, minLength: 2, maxLength: 60}
 *               surname: {type: string, minLength: 2, maxLength: 60}
 *               role: {type: string, enum: [user, admin]}
 *     responses:
 *       '200': {description: Ажуриран кориснички профил}
 *   delete:
 *     summary: Бришење на корисникот и поврзаните записи (само за администратор)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Записот е избришан}
 * /db:
 *   delete:
 *     summary: Празнење на сите шест колекции, вклучително и корисничките сметки (потребен е клуч за алатката)
 *     security: [{dbKey: []}]
 *     responses:
 *       '200': {description: Базата е испразнета}
 *       '403': {description: Клучот е невалиден или алатката е исклучена}
 *   post:
 *     summary: Внесување почетни податоци во празна база (потребен е клуч за алатката)
 *     security: [{dbKey: []}]
 *     responses:
 *       '201': {description: Почетните податоци се внесени}
 *       '409': {description: Базата веќе содржи податоци}
 */
router.get('/weather', rateLimit({ windowMs: 60000, limit: 60 }), weather);
router.get('/admin/users', requireUser, requireAdmin, admin.users);
router.put('/admin/users/:id', requireUser, requireAdmin, validate('user'), admin.updateUser);
router.delete('/admin/users/:id', requireUser, requireAdmin, admin.deleteUser);
// Алатките за базата користат посебен клуч и кога нема регистрирани сметки.
function dbGuard(req, res, next) {
  const expected = process.env.DB_TOOLS_KEY || '';
  const supplied = req.get('X-DB-Key') || '';
  if (
    !config.dbTools ||
    expected.length < 32 ||
    Buffer.byteLength(supplied) !== Buffer.byteLength(expected) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(supplied))
  )
    throw fail(403, 'Алатката е исклучена или клучот за базата е погрешен.');
  next();
}
router.post('/db', loginLimit, dbGuard, async (req, res) =>
  res.status(201).json(await seedDatabase()),
);
router.delete('/db', loginLimit, dbGuard, async (req, res) => {
  await clearDatabase();
  res.json({ message: 'Сите податоци се избришани, вклучувајќи ги и сметките.' });
});
