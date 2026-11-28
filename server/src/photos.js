import express from 'express';
import sharp from 'sharp';
import { isValidObjectId } from 'mongoose';
import { User, Trip } from './models.js';
import { requireUser, requireAdmin, loadTrip, requireOwner } from './middleware.js';
import { fail } from './validation.js';

/**
 * @openapi
 * /profile/avatar:
 *   get:
 *     summary: Читање на сопствената профилна слика
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Успешно барање}
 *   put:
 *     summary: Промена на сопствената профилна слика
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         image/jpeg: {schema: {type: string, format: binary}}
 *         image/png: {schema: {type: string, format: binary}}
 *         image/webp: {schema: {type: string, format: binary}}
 *     responses:
 *       '200': {description: Успешно барање}
 * /users/{userId}/avatar:
 *   parameters:
 *     - {in: path, name: userId, required: true, schema: {type: string}}
 *   get:
 *     summary: Приказ на јавната профилна слика
 *     responses:
 *       '200': {description: Успешно барање}
 * /admin/profiles/{userId}:
 *   parameters:
 *     - {in: path, name: userId, required: true, schema: {type: string}}
 *   get:
 *     summary: Преглед на профил од администратор
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Успешно барање}
 * /admin/profiles/{userId}/promote:
 *   parameters:
 *     - {in: path, name: userId, required: true, schema: {type: string}}
 *   put:
 *     summary: Доделување администраторска улога
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '200': {description: Успешно барање}
 * /trips/{tripId}/photos:
 *   parameters:
 *     - {in: path, name: tripId, required: true, schema: {type: string}}
 *   get:
 *     summary: Галерија на достапно патување
 *     responses:
 *       '200': {description: Успешно барање}
 *   post:
 *     summary: Додавање фотографија во галеријата
 *     security: [{bearerAuth: []}]
 *     requestBody:
 *       required: true
 *       content:
 *         image/jpeg: {schema: {type: string, format: binary}}
 *         image/png: {schema: {type: string, format: binary}}
 *         image/webp: {schema: {type: string, format: binary}}
 *     responses:
 *       '201': {description: Успешно барање}
 * /trips/{tripId}/photos/{photoId}:
 *   parameters:
 *     - {in: path, name: tripId, required: true, schema: {type: string}}
 *     - {in: path, name: photoId, required: true, schema: {type: string}}
 *   delete:
 *     summary: Бришење фотографија од галеријата
 *     security: [{bearerAuth: []}]
 *     responses:
 *       '204': {description: Успешно барање}
 */
export const photoRouter = express.Router();
// Бајтите се примаат само на рутите за слики, по проверката на дозволите.
const upload = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' });
async function compress(body, size) {
  if (!Buffer.isBuffer(body)) throw fail(415, 'Избери JPEG, PNG или WebP слика.');
  try {
    const image = sharp(body, { limitInputPixels: 32000000 });
    const { format } = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error();
    // Ротацијата го почитува EXIF, а повторното кодирање ги отстранува метаподатоците.
    return await image
      .rotate()
      .resize(size, size, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: 'white' })
      .jpeg({ quality: 78 })
      .toBuffer();
  } catch {
    throw fail(400, 'Сликата е оштетена, преголема или во неподдржан формат.');
  }
}
const preview = (data) => 'data:image/jpeg;base64,' + data.toString('base64');
photoRouter.put('/profile/avatar', requireUser, upload, async (req, res) => {
  const avatar = await compress(req.body, 320);
  await User.updateOne({ _id: req.user._id }, { $set: { avatar, hasAvatar: true } });
  res.json({ avatar: preview(avatar) });
});
// Јавниот приказ на авторот враќа само JPEG, без е-пошта и останати податоци од профилот.
photoRouter.get('/users/:userId/avatar', async (req, res) => {
  const user = await User.findById(req.params.userId).select('avatar');
  if (!user?.avatar) throw fail(404, 'Нема профилна фотографија.');
  res.type('jpeg').set('X-Content-Type-Options', 'nosniff').send(user.avatar);
});
photoRouter.get('/profile/avatar', requireUser, async (req, res) => {
  const user = await User.findById(req.user._id).select('avatar');
  res.json({ avatar: user?.avatar ? preview(user.avatar) : null });
});
// param го проверува форматот на userId кај сите рути што го содржат тој параметар. Администраторските рути дополнително ја проверуваат улогата.
photoRouter.param('userId', (req, res, next, id) =>
  next(isValidObjectId(id) ? undefined : fail(400, 'Невалиден профил.')),
);
photoRouter.get('/admin/profiles/:userId', requireUser, requireAdmin, async (req, res) => {
  const user = await User.findById(req.params.userId).select('name surname email role +avatar');
  if (!user) throw fail(404, 'Профилот не постои.');
  res.json({ ...user.toObject(), avatar: user.avatar ? preview(user.avatar) : null });
});
photoRouter.put('/admin/profiles/:userId/promote', requireUser, requireAdmin, async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.userId, { role: 'admin' }, { new: true });
  if (!user) throw fail(404, 'Профилот не постои.');
  res.json({ role: user.role });
});
photoRouter.get('/trips/:tripId/photos', loadTrip, async (req, res) => {
  const trip = await Trip.findById(req.trip._id).select('photos');
  res
    .set('Cache-Control', 'private, no-store')
    .json((trip?.photos || []).map((p) => ({ id: p.id, src: preview(p.data) })));
});
photoRouter.post(
  '/trips/:tripId/photos',
  requireUser,
  loadTrip,
  requireOwner,
  upload,
  async (req, res) => {
    const data = await compress(req.body, 1280);
    if (data.length > 900000) throw fail(413, 'Избери помала фотографија.');
    // photos.7 е осмата позиција во низата. $push додава слика само додека таа позиција е празна, дури и при истовремени барања.
    const result = await Trip.updateOne(
      { _id: req.trip._id, 'photos.7': { $exists: false } },
      { $push: { photos: { data } } },
    );
    if (!result.modifiedCount) throw fail(409, 'Во галеријата има место за осум фотографии.');
    res.status(201).json({ message: 'Фотографијата е додадена.' });
  },
);
photoRouter.delete(
  '/trips/:tripId/photos/:photoId',
  requireUser,
  loadTrip,
  requireOwner,
  async (req, res) => {
    if (!isValidObjectId(req.params.photoId)) throw fail(400, 'Невалидна фотографија.');
    const result = await Trip.updateOne(
      { _id: req.trip._id },
      { $pull: { photos: { _id: req.params.photoId } } },
    );
    if (!result.modifiedCount) throw fail(404, 'Фотографијата не постои.');
    res.sendStatus(204);
  },
);
