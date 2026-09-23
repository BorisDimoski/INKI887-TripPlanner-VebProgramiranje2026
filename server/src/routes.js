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
router.use(authenticate);
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: 'Премногу обиди. Обидете се повторно за 15 минути.' },
});

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Register a user (role is always user)
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Register'
 *     responses:
 *       '201': {description: JWT token and user}
 *       '400': {description: Invalid input}
 *       '409': {description: Email already registered}
 * /auth/login:
 *   post:
 *     summary: Sign in
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Login'
 *     responses:
 *       '200': {description: JWT token and user}
 *       '401': {description: Incorrect credentials}
 * /auth/me:
 *   get:
 *     summary: Current user
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: User profile}
 *       '401': {description: Authentication required}
 */
router.post('/auth/register', loginLimit, validate('register'), auth.register);
router.post('/auth/login', loginLimit, validate('login'), auth.login);
router.get('/auth/me', requireUser, (req, res) => res.json(req.user));

/**
 * @openapi
 * /trips:
 *   get:
 *     summary: Public and accessible trips (maximum 200)
 *     tags: [Trips]
 *     parameters:
 *       - {in: query, name: q, schema: {type: string}, description: Title or destination}
 *       - {in: query, name: mine, schema: {type: boolean}}
 *     responses:
 *       '200': {description: Trip list}
 *   post:
 *     summary: Create a trip
 *     tags: [Trips]
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/TripInput'}
 *     responses:
 *       '201': {description: Trip created}
 *       '400': {description: Invalid input}
 * /trips/{tripId}:
 *   parameters:
 *     - {$ref: '#/components/parameters/tripId'}
 *   get:
 *     summary: Trip with activities, expenses and comments
 *     tags: [Trips]
 *     responses:
 *       '200': {description: Trip detail}
 *       '404': {description: Missing or inaccessible trip}
 *   put:
 *     summary: Update trip (owner or administrator)
 *     tags: [Trips]
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: {$ref: '#/components/schemas/TripInput'}
 *     responses:
 *       '200': {description: Updated}
 *       '403': {description: Forbidden}
 *   delete:
 *     summary: Delete trip and dependent records (owner or administrator)
 *     tags: [Trips]
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 *       '403': {description: Forbidden}
 */
router.get('/trips', trips.list);
router.post('/trips', requireUser, validate('trip'), trips.create);
router.get('/trips/:tripId', loadTrip, trips.detail);
router.put('/trips/:tripId', requireUser, loadTrip, requireOwner, validate('trip'), trips.update);
router.delete('/trips/:tripId', requireUser, loadTrip, requireOwner, trips.remove);
router.put('/trips/:tripId/ratings', requireUser, loadTrip, validate('rating'), trips.rate);
router.delete('/trips/:tripId/ratings/:id', requireUser, loadTrip, trips.deleteRating);

// Each nested collection uses the same REST pattern; JSDoc paths live alongside these routes.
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
 *     summary: Seven-day forecast from Open-Meteo (not a forecast for arbitrary travel dates)
 *     tags: [Weather]
 *     parameters:
 *       - {in: query, name: city, required: true, schema: {type: string}, example: Ohrid}
 *     responses:
 *       '200': {description: Resolved place and daily forecast}
 *       '404': {description: City not found}
 *       '502': {description: External service unavailable}
 * /admin/users:
 *   get:
 *     summary: List users (administrator only)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Users without password hashes}
 * /admin/users/{id}:
 *   parameters:
 *     - {$ref: '#/components/parameters/id'}
 *   put:
 *     summary: Change name and role (administrator only)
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
 *       '200': {description: Updated user}
 *   delete:
 *     summary: Delete user and dependent records (administrator only)
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Deleted}
 * /db:
 *   delete:
 *     summary: Clear all six collections including accounts (requires DB tools key)
 *     security: [{dbKey: []}]
 *     responses:
 *       '200': {description: Database cleared}
 *       '403': {description: Invalid key or disabled tools}
 *   post:
 *     summary: Seed an empty database (requires DB tools key)
 *     security: [{dbKey: []}]
 *     responses:
 *       '201': {description: Seed complete}
 *       '409': {description: Database not empty}
 */
router.get('/weather', rateLimit({ windowMs: 60000, limit: 60 }), weather);
router.get('/admin/users', requireUser, requireAdmin, admin.users);
router.put('/admin/users/:id', requireUser, requireAdmin, validate('user'), admin.updateUser);
router.delete('/admin/users/:id', requireUser, requireAdmin, admin.deleteUser);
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
