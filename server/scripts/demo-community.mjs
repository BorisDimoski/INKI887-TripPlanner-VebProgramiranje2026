import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/database.js';
import { config } from '../src/config.js';
import { User, Trip, Comment, Rating } from '../src/models.js';
import { schemas } from '../src/validation.js';

// Без аргумент се проверува планот локално. --apply додава една цела серија во Atlas.
const names = 'Елена Давид Марија Александар Нина Марко Теа Филип Мила Бојан'.split(' ');
const surnames = 'Петровска Стојановска Николовска Ангеловска Илиевска Трајковска Колевска Димовска Тодоровска Марковска'.split(' ');
const routes = [
  ['Охрид', 'Ohrid', 'lake', 'Канео', 'Стар град', 'Плаошник', 'Самоилова тврдина'],
  ['Битола', 'Bitola', 'city', 'Широк Сокак', 'Хераклеја', 'Саат-кула', 'Стара чаршија'],
  ['Скопје', 'Skopje', 'city', 'Камени мост', 'Стара чаршија', 'Кале', 'Градски парк'],
  ['Струга', 'Struga', 'lake', 'Кеј на Црн Дрим', 'Мост на поезијата', 'Градска плажа', 'Стара чаршија'],
  ['Крушево', 'Krushevo', 'mountain', 'Мечкин Камен', 'Македониум', 'Крушевско Езеро', 'Гумење'],
  ['Рим', 'Rome', 'city', 'Колосеум', 'Пантеон', 'Пјаца Навона', 'Фонтана ди Треви'],
  ['Виена', 'Vienna', 'city', 'Шенбрун', 'Белведере', 'Пратер', 'Штефансплац'],
  ['Прага', 'Prague', 'city', 'Карлов мост', 'Староградски плоштад', 'Петршин', 'Прашки замок'],
  ['Блед', 'Bled', 'lake', 'Бледско Езеро', 'Бледски замок', 'Мала Осојница', 'Велика Зака'],
  ['Атина', 'Athens', 'city', 'Акропол', 'Плака', 'Монастираки', 'Национална градина'],
  ['Солун', 'Thessaloniki', 'city', 'Бела кула', 'Аристотелов плоштад', 'Ротонда', 'Ано Поли'],
  ['Љубљана', 'Ljubljana', 'city', 'Тромостовје', 'Парк Тиволи', 'Змејски мост', 'Љубљански замок'],
  ['Венеција', 'Venice', 'city', 'Ријалто', 'Сан Марко', 'Канареџо', 'Дорсодуро'],
  ['Салцбург', 'Salzburg', 'mountain', 'Мирабел', 'Хоенсалцбург', 'Гетрајдегасе', 'Монашки рид'],
  ['Будимпешта', 'Budapest', 'city', 'Рибарски бастион', 'Верижен мост', 'Маргаретин остров', 'Централен пазар'],
  ['Дојран', 'Dojran', 'lake', 'Дојранско Езеро', 'Стар Дојран', 'Нов Дојран', 'Градска плажа'],
];
const day = 86400000;
const stamp = (kind, ...parts) => new mongoose.Types.ObjectId(
  createHash('sha256').update(['trip-planner-demo-v1', kind, ...parts].join('/')).digest('hex').slice(0, 24),
);
const iso = (date) => date.toISOString().slice(0, 10);

function makePlan() {
  const users = [], trips = [], comments = [], ratings = [], counts = [];
  const today = new Date(iso(new Date())).getTime();
  for (let i = 0; i < 100; i++) {
    const surname = surnames[Math.floor(i / 10)];
    users.push({
      _id: stamp('user', i), name: names[i % 10], surname: (i % 2 ? surname.slice(0, -1) : surname) + ' (демо)',
      email: `traveler-${i + 1}@community.trip-planner.invalid`, role: 'user',
    });
  }
  for (const [i, user] of users.entries()) {
    const n = ((i % 50) * 7) % 15;
    const count = i < 50 ? n : 14 - n;
    counts.push(count);
    for (let j = 0; j < count; j++) {
      const k = trips.length;
      const [city, destination, cover, ...places] = routes[k % routes.length];
      const variant = Math.floor(k / routes.length);
      const start = variant % places.length;
      const step = variant % 2 === 0 ? 1 : -1;
      const stops = Array.from({ length: 2 + ((i + j) % 3) }, (_, s) => ({
        city, place: places[(start + s * step + places.length) % places.length],
      }));
      const first = stops[0].place, last = stops.at(-1).place;
      const titles = [
        `Пеш низ ${city} од ${first}`, `${city} со фотоапаратот • ${first}`,
        `Утро во ${city} кај ${first}`, `Попладневна прошетка од ${first}`,
        `${city} со мал буџет • ${first}`, `Семејна прошетка од ${first}`,
        `Бавен ритам во ${city} • ${first}`, `Прва посета на ${city} • ${first}`,
        `На гости во ${city} • ${first}`, `Патнички белешки од ${first}`,
        `Со пријатели низ ${city} • ${first}`,
      ];
      const startDate = new Date(today + (((k * 11) % 180) + 1) * day);
      const duration = 2 + (k % 5);
      const payload = schemas.trip.parse({
        title: titles[Math.floor(variant / places.length)], destination, cover, stops,
        description: `Демо-патување. Почнуваме кај ${first}, а последната станица е ${last}. Планот опфаќа ${duration} дена во ${city} со време за прошетка и локална храна.`,
        startDate: iso(startDate), endDate: iso(new Date(+startDate + (duration - 1) * day)),
        budget: duration * (35 + ((k * 13) % 75)), visibility: 'public',
      });
      const trip = stamp('trip', i, j);
      const published = today - (1 + ((k * 43) % 900)) * 3600000;
      trips.push({ ...payload, _id: trip, owner: user._id, createdAt: new Date(published) });
      const phrases = [
        `Колку време предвидувате за ${first}?`,
        `Дали околу ${last} има добро место за ручек?`,
        `Ми се допаѓа што планот остава време и за прошетка низ ${city}.`,
        `Вреди да се остави уште еден час кај ${last} за фотографии.`,
        `Може ли делот од ${first} до ${last} да се помине пеш?`,
        `Ова би било интересно за прва посета на ${city}.`,
      ];
      // Поместувањето од 1 до 99 секогаш избира друг профил, со различен глас по патување.
      for (let c = 0; c < 1 + k % 3; c++) {
        const author = users[(i + 1 + (k + c * 13) % 99) % users.length]._id;
        comments.push({ _id: stamp('comment', i, j, c), trip, author,
          text: phrases[(k + c) % phrases.length], createdAt: new Date(published + (c + 1) * 60000) });
      }
      for (let r = 0; r < 1 + k % 5; r++) {
        const author = users[(i + 1 + (k + r * 7) % 99) % users.length]._id;
        ratings.push({ _id: stamp('rating', i, j, r), trip, author, value: [5, 4, 3, 5, 4, 2, 5, 1, 4][(k + r) % 9] });
      }
    }
  }
  assert.equal(trips.length, 700);
  assert.equal(new Set(counts).size, 15);
  assert.equal(new Set(users.map(u => u.email)).size, 100);
  const owners = new Map(trips.map(t => [String(t._id), String(t.owner)]));
  const votes = new Set();
  for (const rating of ratings) {
    const vote = String(rating.trip) + '/' + rating.author;
    assert.notEqual(owners.get(String(rating.trip)), String(rating.author));
    assert.ok(!votes.has(vote));
    votes.add(vote);
  }
  return { users, trips, comments, ratings, counts };
}

async function run() {
  const plan = makePlan();
  const batches = [[User, plan.users], [Trip, plan.trips], [Comment, plan.comments], [Rating, plan.ratings]];
  const mode = process.argv[2];
  console.log('Demo plan:', Object.fromEntries(batches.map(([model, rows]) => [model.modelName, rows.length])));
  if (!mode) return;
  if (!['--apply', '--verify'].includes(mode)) throw Error('Expected --apply or --verify');
  if (!config.production || !new URL(config.mongoUri).hostname.endsWith('.mongodb.net'))
    throw Error('The active project configuration must point to its production Atlas database.');
  mongoose.set('autoIndex', false);
  mongoose.set('autoCreate', false);
  const conn = await connectDatabase();
  const ids = (rows) => rows.map(row => row._id);
  async function verify(session) {
    for (const [model, rows] of batches)
      assert.equal(await model.countDocuments({ _id: { $in: ids(rows) } }).session(session), rows.length);
    const grouped = await Trip.aggregate([
      { $match: { owner: { $in: ids(plan.users) }, visibility: 'public' } },
      { $group: { _id: '$owner', count: { $sum: 1 } } },
    ]).session(session);
    const counts = new Map(grouped.map(g => [String(g._id), g.count]));
    assert.deepEqual(plan.users.map(u => counts.get(String(u._id)) || 0), plan.counts);
  }
  if (mode === '--apply') {
    // Синтетички профили без позната лозинка. Директниот внес не испраќа пораки за регистрација.
    for (const user of plan.users) user.password = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
    await conn.transaction(async session => {
      if (await User.exists({ _id: plan.users[0]._id }).session(session)) {
        await verify(session);
        return;
      }
      for (const [model, rows] of batches) await model.insertMany(rows, { session, ordered: true });
      await verify(session);
    });
  }
  await verify(null);
  console.log('Verified database:', conn.name, '| Posts per user: 0–14 | Users with zero posts:', plan.counts.filter(n => !n).length);
}

try { await run(); } catch (err) {
  console.error('Community seed failed:', err.codeName || err.code || err.name);
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }
