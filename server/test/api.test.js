import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
process.env.JWT_SECRET = 'test-only-secret-with-more-than-32-characters';
process.env.SMTP_ENABLED = 'false';
process.env.ENABLE_DB_TOOLS = 'true';
process.env.DB_TOOLS_KEY = 'test-only-database-key-with-32-characters';
const { app } = await import('../src/app.js');
const { User, Activity, Expense, Comment, Rating, Trip } = await import('../src/models.js');
let mongo, alice, bob, admin, tripId;
const payload = {
  title: 'Охридско патување',
  destination: 'Ohrid',
  description: 'Нашиот план',
  startDate: '2027-06-01',
  endDate: '2027-06-04',
  budget: 250,
  visibility: 'public',
  cover: 'lake',
  stops: [
    { city: 'Ohrid', place: 'Канео' },
    { city: 'Struga', place: 'Чаршија' },
  ],
};
// Фотографиите и дозволите се проверуваат со привремени сметки и вистински PNG во тест-базата.
test('Фотографии на профил и приватно патување и доделување улога', async () => {
  const sharp = (await import('sharp')).default;
  const picture = await sharp({ create: { width: 10, height: 10, channels: 3, background: 'red' } }).png().toBuffer();
  async function account(email) {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Тест', surname: 'Патник', email, password: 'Photo12345'
    }).expect(201);
    return response.body;
  }
  const owner = await account('photos@example.com');
  const reader = await account('reader@example.com');
  const post = await request(app).post('/api/trips').set(auth(owner.token)).send({ ...payload, visibility: 'private' }).expect(201);
  const path = '/api/trips/' + post.body._id + '/photos';
  await request(app).get(path).expect(404);
  await request(app).post(path).set(auth(reader.token)).type('png').send(picture).expect(404);
  await request(app).post(path).set(auth(owner.token)).type('png').send(Buffer.from('invalid')).expect(400);
  await request(app).post(path).set(auth(owner.token)).type('png').send(picture).expect(201);
  const gallery = await request(app).get(path).set(auth(owner.token)).expect(200);
  assert.match(gallery.body[0].src, /^data:image\/jpeg;base64,/);
  await request(app).delete(path + '/' + gallery.body[0].id).set(auth(owner.token)).expect(204);
  await request(app).put('/api/profile/avatar').set(auth(reader.token)).type('png').send(picture).expect(200);
  const profile = '/api/admin/profiles/' + reader.user._id;
  await request(app).put(profile + '/promote').set(auth(reader.token)).expect(403);
  await User.updateOne({ _id: owner.user._id }, { role: 'admin' });
  const view = await request(app).get(profile).set(auth(owner.token)).expect(200);
  assert.ok(view.body.avatar && !view.body.password);
  await request(app).get('/api/users/' + reader.user._id + '/avatar').expect('Content-Type', /image\/jpeg/).expect(200);
  const stored = await request(app).get('/api/profile/avatar').set(auth(reader.token)).expect(200);
  assert.equal(stored.body.avatar, view.body.avatar);
  const uploads = await Promise.all(Array.from({ length: 9 }, () =>
    request(app).post(path).set(auth(owner.token)).type('png').send(picture)
  ));
  assert.equal(uploads.filter(result => result.status === 201).length, 8);
  assert.equal(uploads.filter(result => result.status === 409).length, 1);
  await request(app).put('/api/trips/' + post.body._id).set(auth(owner.token)).send(payload).expect(200);
  const shared = await request(app).get(path).expect(200);
  assert.equal(shared.body.length, 8);
  await request(app).put(profile + '/promote').set(auth(owner.token)).expect(200);
  await request(app).get('/api/admin/users').set(auth(reader.token)).expect(200);
  // Останатите циклуси започнуваат без патувања и сметки од оваа проверка.
  await request(app).delete('/api/trips/' + post.body._id).set(auth(owner.token)).expect(204);
  await User.deleteMany({ _id: { $in: [owner.user._id, reader.user._id] } });
});
const auth = (token) => ({ Authorization: `Bearer ${token}` });
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Rating.init()]);
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
test('Циклус 1 – регистрација, JWT, повторена адреса за е-пошта, улоги и заштита на лозинката', async () => {
  const register = async (email) =>
    request(app)
      .post('/api/auth/register')
      .send({ name: 'Ана', surname: 'Петровска', email, password: 'Password123!', role: 'admin' });
  const a = await register('alice@example.com');
  assert.equal(a.status, 201);
  alice = a.body.token;
  assert.equal(a.body.user.role, 'user');
  assert.equal(a.body.user.password, undefined);
  bob = (await register('bob@example.com')).body.token;
  const ad = await register('admin@example.com');
  admin = ad.body.token;
  await User.updateOne({ _id: ad.body.user._id }, { role: 'admin' });
  assert.equal((await register('alice@example.com')).status, 409);
  assert.equal(
    (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'bad' })
    ).status,
    401,
  );
  assert.equal(
    (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'Password123!' })
    ).status,
    200,
  );
  assert.equal((await request(app).get('/api/auth/me').set(auth(alice))).status, 200);
  assert.equal((await request(app).get('/api/admin/users').set(auth(alice))).status, 403);
  assert.equal((await request(app).get('/api/admin/users').set(auth(admin))).status, 200);
});
test('Циклус 1 – дозволи за гости, сопственост на патувањата, приватни планови и проверка на внесот', async () => {
  assert.equal((await request(app).post('/api/trips').send(payload)).status, 401);
  const created = await request(app).post('/api/trips').set(auth(alice)).send(payload);
  assert.equal(created.status, 201);
  tripId = created.body._id;
  assert.equal(created.body.stops.length, 2);
  assert.equal(
    (await request(app).put(`/api/trips/${tripId}`).set(auth(bob)).send(payload)).status,
    403,
  );
  assert.equal(
    (
      await request(app)
        .post('/api/trips')
        .set(auth(alice))
        .send({ ...payload, endDate: '2027-05-01' })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(app)
        .post('/api/trips')
        .set(auth(alice))
        .send({ ...payload, startDate: '2027-02-30' })
    ).status,
    400,
  );
  assert.equal(
    (
      await request(app)
        .post('/api/trips')
        .set(auth(alice))
        .send({ ...payload, stops: [] })
    ).status,
    400,
  );
  const hidden = await request(app)
    .post('/api/trips')
    .set(auth(alice))
    .send({ ...payload, visibility: 'private' });
  assert.equal((await request(app).get(`/api/trips/${hidden.body._id}`)).status, 404);
  assert.equal(
    (await request(app).get(`/api/trips/${hidden.body._id}`).set(auth(bob))).status,
    404,
  );
  assert.equal(
    (await request(app).get(`/api/trips/${hidden.body._id}`).set(auth(admin))).status,
    200,
  );
  assert.equal((await request(app).get('/api/trips?q=Охрид')).body.length, 1);
  assert.equal((await request(app).get('/api/trips?q=.*')).body.length, 0);
});
test('Циклус 2 – управување со активности и трошоци, проверка на датумите и на припадноста на записите кон патувањето', async () => {
  const activity = {
    title: 'Канео',
    date: '2027-06-01',
    time: '10:30',
    category: 'visit',
    notes: '',
  };
  const path = `/api/trips/${tripId}`;
  assert.equal(
    (await request(app).post(`${path}/activities`).set(auth(bob)).send(activity)).status,
    403,
  );
  assert.equal(
    (
      await request(app)
        .post(`${path}/activities`)
        .set(auth(alice))
        .send({ ...activity, date: '2027-07-01' })
    ).status,
    400,
  );
  const added = await request(app).post(`${path}/activities`).set(auth(alice)).send(activity);
  assert.equal(added.status, 201);
  assert.equal(
    (
      await request(app)
        .put(`${path}/activities/${added.body._id}`)
        .set(auth(alice))
        .send({ ...activity, time: '12:00' })
    ).status,
    200,
  );
  assert.equal(
    (
      await request(app)
        .put(path)
        .set(auth(alice))
        .send({ ...payload, startDate: '2027-06-02' })
    ).status,
    400,
  );
  const expense = await request(app)
    .post(`${path}/expenses`)
    .set(auth(alice))
    .send({ title: 'Ручек', amount: 20, category: 'food' });
  assert.equal(expense.status, 201);
  assert.equal(
    (
      await request(app)
        .put(`${path}/expenses/${expense.body._id}`)
        .set(auth(alice))
        .send({ title: 'Ручек', amount: 25, category: 'food' })
    ).status,
    200,
  );
  assert.equal(
    (
      await request(app)
        .post(`${path}/expenses`)
        .set(auth(alice))
        .send({ title: 'Ручек', amount: -5, category: 'food' })
    ).status,
    400,
  );
  const detail = await request(app).get(path);
  assert.equal(detail.body.activities[0].time, '12:00');
  assert.equal(detail.body.expenses[0].amount, 25);
});
test('Циклус 2 – коментари, една оценка по корисник, забрана за оценување сопствено патување и бришење поврзани записи', async () => {
  const path = `/api/trips/${tripId}`;
  assert.equal(
    (await request(app).post(`${path}/comments`).send({ text: 'Одлично!' })).status,
    401,
  );
  const comment = await request(app)
    .post(`${path}/comments`)
    .set(auth(bob))
    .send({ text: 'Одлично патување!' });
  assert.equal(comment.status, 201);
  const commentPath = path + '/comments/' + comment.body._id;
  await request(app).delete(commentPath).expect(401);
  const visitor = await request(app).post('/api/auth/register').send({
    name: 'Трет', surname: 'Патник', email: 'visitor@example.com', password: 'Visitor12345'
  }).expect(201);
  await request(app).delete(commentPath).set(auth(visitor.body.token)).expect(403);
  await request(app).delete(path).set(auth(visitor.body.token)).expect(403);
  assert.ok(await Comment.exists({ _id: comment.body._id }));
  for (const token of [bob, alice, admin]) {
    const sample = await request(app).post(path + '/comments').set(auth(bob)).send({ text: 'Совет за патувањето' }).expect(201);
    await request(app).delete(path + '/comments/' + sample.body._id).set(auth(token)).expect(204);
  }
  assert.equal(
    (
      await request(app)
        .put(`${path}/comments/${comment.body._id}`)
        .set(auth(alice))
        .send({ text: 'Промена' })
    ).status,
    403,
  );
  assert.equal(
    (
      await request(app)
        .put(`${path}/comments/${comment.body._id}`)
        .set(auth(bob))
        .send({ text: 'Убав план!' })
    ).status,
    200,
  );
  assert.equal(
    (await request(app).put(`${path}/ratings`).set(auth(alice)).send({ value: 5 })).status,
    400,
  );
  assert.equal(
    (await request(app).put(`${path}/ratings`).set(auth(bob)).send({ value: 6 })).status,
    400,
  );
  assert.equal(
    (await request(app).put(`${path}/ratings`).set(auth(bob)).send({ value: 4 })).status,
    200,
  );
  assert.equal(
    (await request(app).put(`${path}/ratings`).set(auth(bob)).send({ value: 5 })).status,
    200,
  );
  assert.equal(await Rating.countDocuments({ trip: tripId }), 1);
  const list = await request(app).get('/api/trips');
  assert.equal(list.body.find((t) => t._id === tripId).rating.average, 5);
  assert.equal((await request(app).delete(path).set(auth(bob))).status, 403);
  assert.equal((await request(app).delete(path).set(auth(alice))).status, 204);
  for (const model of [Activity, Expense, Comment, Rating])
    assert.equal(await model.countDocuments({ trip: tripId }), 0);
});
test('Циклус 2 – API-документација, грешки од надворешни услуги и заштита на алатките за базата', async () => {
  const spec = await request(app).get('/api/swagger.json');
  assert.equal(spec.status, 200);
  assert.ok(spec.body.paths['/trips']);
  assert.equal((await request(app).get('/api/weather?city=x')).status, 400);
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('offline');
  };
  try {
    assert.equal((await request(app).get('/api/weather?city=Ohrid')).status, 502);
  } finally {
    globalThis.fetch = original;
  }
  assert.equal((await request(app).delete('/api/db')).status, 403);
  assert.equal(
    (await request(app).delete('/api/db').set('X-DB-Key', process.env.DB_TOOLS_KEY)).status,
    200,
  );
  assert.equal(await User.countDocuments(), 0);
  assert.equal(await Trip.countDocuments(), 0);
});
test('Циклус 5 – повторен внес на почетни податоци, администраторска модерација и обработка на надворешни податоци', async () => {
  process.env.ADMIN_EMAIL = 'seed-admin@example.com';
  process.env.ADMIN_PASSWORD = 'SeedPassword123!';
  const seeded = await request(app).post('/api/db').set('X-DB-Key', process.env.DB_TOOLS_KEY);
  assert.equal(seeded.status, 201);
  assert.equal(await Trip.countDocuments(), 3);
  assert.equal(
    (await request(app).post('/api/db').set('X-DB-Key', process.env.DB_TOOLS_KEY)).status,
    409,
  );
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  const token = login.body.token;
  const added = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Петар', surname: 'Петров', email: 'p@example.com', password: 'Password123!' });
  const path = `/api/admin/users/${added.body.user._id}`;
  assert.equal(
    (
      await request(app)
        .put(path)
        .set(auth(token))
        .send({ name: 'Петар', surname: 'Петров', role: 'admin' })
    ).status,
    200,
  );
  assert.equal((await request(app).delete(path).set(auth(token))).status, 204);
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () =>
      ++calls === 1
        ? {
            results: [
              { name: 'Ohrid', country: 'North Macedonia', latitude: 41.1, longitude: 20.8 },
            ],
          }
        : {
            daily: {
              time: ['2027-06-01'],
              temperature_2m_max: [25],
              temperature_2m_min: [15],
              precipitation_probability_max: [10],
            },
          },
  });
  try {
    const weather = await request(app).get('/api/weather?city=Ohrid');
    assert.equal(weather.status, 200);
    assert.equal(weather.body.daily.temperature_2m_max[0], 25);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
  }
  const spec = (await request(app).get('/api/swagger.json')).body;
  assert.ok(spec.paths['/trips/{tripId}/ratings']);
  assert.ok(spec.paths['/trips/{tripId}/activities']);
});
