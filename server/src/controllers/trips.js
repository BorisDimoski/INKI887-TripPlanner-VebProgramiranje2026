import { Trip, Activity, Expense, Comment, Rating } from '../models.js';
import { fail } from '../validation.js';

// mine ги избира сопствените планови. При општо пребарување q ги стеснува резултатите што корисникот смее да ги види.
export async function list(req, res) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const filter =
    req.query.mine === 'true'
      ? req.user
        ? { owner: req.user._id }
        : { _id: null }
      : req.user?.role === 'admin'
        ? {}
        : { $or: [{ visibility: 'public' }, ...(req.user ? [{ owner: req.user._id }] : [])] };
  if (q)
    filter.$and = [
      {
        $or: ['title', 'destination'].map((key) => ({
          [key]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
        })),
      },
    ];
  const data = await Trip.find(filter)
    .populate('owner', 'name surname hasAvatar')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  const ratings = await Rating.aggregate([
    { $match: { trip: { $in: data.map((t) => t._id) } } },
    { $group: { _id: '$trip', average: { $avg: '$value' }, count: { $sum: 1 } } },
  ]);
  res.json(
    data.map((trip) => ({
      ...trip,
      rating: ratings.find((r) => String(r._id) === String(trip._id)) || { average: 0, count: 0 },
    })),
  );
}
// Идентификаторот на сопственикот се зема од сесијата.
export async function create(req, res) {
  res.status(201).json(await Trip.create({ ...req.body, owner: req.user._id }));
}
// Promise.all ги чита четирите колекции паралелно. Со populate кон коментарите и оценките се додаваат податоци за авторот.
export async function detail(req, res) {
  const trip = req.trip;
  const [activities, expenses, comments, ratings] = await Promise.all([
    Activity.find({ trip: trip._id }).sort({ date: 1, time: 1 }),
    Expense.find({ trip: trip._id }).sort({ createdAt: -1 }),
    Comment.find({ trip: trip._id }).populate('author', 'name surname hasAvatar').sort({ createdAt: -1 }),
    Rating.find({ trip: trip._id }).populate('author', 'name surname'),
  ]);
  res.json({ trip, activities, expenses, comments, ratings });
}
// Промената на периодот мора да ги опфаќа сите веќе закажани активности.
export async function update(req, res) {
  const outside = await Activity.exists({
    trip: req.trip._id,
    $or: [
      { date: { $lt: new Date(req.body.startDate) } },
      { date: { $gt: new Date(req.body.endDate) } },
    ],
  });
  if (outside)
    throw fail(400, 'Постојат активности надвор од новите датуми. Прво изменете ги активностите.');
  Object.assign(req.trip, req.body);
  res.json(await req.trip.save());
}
// Поврзаните записи се бришат пред патувањето за да не останат записи без соодветно патување.
export async function removeTrip(id) {
  await Promise.all([
    Activity.deleteMany({ trip: id }),
    Expense.deleteMany({ trip: id }),
    Comment.deleteMany({ trip: id }),
    Rating.deleteMany({ trip: id }),
  ]);
  await Trip.deleteOne({ _id: id });
}
export async function remove(req, res) {
  await removeTrip(req.trip._id);
  res.status(204).end();
}
const models = { activities: Activity, expenses: Expense, comments: Comment };
// Моделот се избира според патеката, а секој запис се врзува за вчитаното патување.
export const saveChild =
  (type, editing = false) =>
  async (req, res) => {
    if (type === 'activities') {
      const date = new Date(req.body.date);
      if (date < req.trip.startDate || date > req.trip.endDate)
        throw fail(400, 'Активноста мора да биде во датумите на патувањето.');
    }
    let item;
    if (editing) {
      item = await models[type].findOne({ _id: req.params.id, trip: req.trip._id });
      if (!item) throw fail(404, 'Записот не е пронајден.');
      if (
        type === 'comments' &&
        req.user.role !== 'admin' &&
        String(item.author) !== String(req.user._id)
      )
        throw fail(403, 'Може да го измените само својот коментар.');
      Object.assign(item, req.body);
      await item.save();
    } else
      item = await models[type].create({
        ...req.body,
        trip: req.trip._id,
        ...(type === 'comments' ? { author: req.user._id } : {}),
      });
    res.status(editing ? 200 : 201).json(item);
  };
// Коментар може да избрише неговиот автор, сопственикот на патувањето или администратор. saveChild посебно го проверува правото на уредување.
export const deleteChild = (type) => async (req, res) => {
  const item = await models[type].findOne({ _id: req.params.id, trip: req.trip._id });
  if (!item) throw fail(404, 'Записот не е пронајден.');
  if (
    type === 'comments' &&
    req.user.role !== 'admin' &&
    String(item.author) !== String(req.user._id) &&
    String(req.trip.owner._id) !== String(req.user._id)
  )
    throw fail(403, 'Немате дозвола за бришење.');
  await item.deleteOne();
  res.status(204).end();
};
// upsert ја создава првата оценка за парот патување и автор. Следниот избор на ѕвезда го менува истиот запис.
export async function rate(req, res) {
  if (String(req.trip.owner._id) === String(req.user._id))
    throw fail(400, 'Не можете да го оцените сопственото патување.');
  const rating = await Rating.findOneAndUpdate(
    { trip: req.trip._id, author: req.user._id },
    { value: req.body.value },
    { upsert: true, new: true, runValidators: true },
  );
  res.json(rating);
}
// Оценката може да ја отстрани нејзиниот автор или администратор.
export async function deleteRating(req, res) {
  const rating = await Rating.findOne({ _id: req.params.id, trip: req.trip._id });
  if (!rating) throw fail(404, 'Оценката не е пронајдена.');
  if (req.user.role !== 'admin' && String(rating.author) !== String(req.user._id))
    throw fail(403, 'Немате дозвола.');
  await rating.deleteOne();
  res.status(204).end();
}
