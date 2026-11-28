import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'password-reset-test-secret-at-least-32-characters';
process.env.SMTP_ENABLED = 'false';
process.env.CLIENT_ORIGIN = 'https://pateka.example';
const { app } = await import('../src/app.js');
const { User } = await import('../src/models.js');
const email = 'reset@example.test';
const forgot = (address) =>
  request(app)
    .post('/api/auth/forgot-password')
    .set('Host', 'untrusted.example')
    .set('Origin', 'https://untrusted.example')
    .send({ email: address });
const reset = (token, password) =>
  request(app).post('/api/auth/reset-password').send({ token, password });
const login = (password) => request(app).post('/api/auth/login').send({ email, password });
const me = (token) =>
  request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer ' + token);
let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test('Обновување со испратен линк, истекување, еднократна употреба и одјава на старите сесии', async (t) => {
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ана', surname: 'Патник', email, password: 'Original123' })
    .expect(201);
  // Сметката и JWT без поле за верзија го претставуваат форматот од пред воведување на обновата.
  const id = registered.body.user._id;
  await User.updateOne({ _id: id }, { $unset: { sessionVersion: 1 } });
  const legacy = jwt.sign({}, process.env.JWT_SECRET, { subject: id, expiresIn: '1h' });
  await me(legacy).expect(200);

  // Се задржува испратената порака во меморија без вистинска SMTP врска.
  const messages = [];
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async (message) => messages.push(message),
  }));
  process.env.SMTP_ENABLED = 'true';
  t.after(() => {
    process.env.SMTP_ENABLED = 'false';
  });
  const requestToken = async () => {
    const response = await forgot(email.toUpperCase()).expect(200);
    const message = messages.at(-1);
    assert.equal(message.to, email);
    const url = new URL(message.text.match(/https?:\/\/\S+/)[0]);
    assert.equal(url.origin, process.env.CLIENT_ORIGIN);
    assert.equal(url.pathname, '/reset-password');
    assert.equal(url.search, '');
    const token = new URLSearchParams(url.hash.slice(1)).get('token');
    assert.match(token, /^[0-9a-f]{64}$/);
    return { token, response };
  };
  const unknown = await forgot('absent@example.test').expect(200);
  assert.equal(messages.length, 0);
  const first = await requestToken();
  assert.deepEqual(unknown.body, first.response.body);
  assert.deepEqual(Object.keys(first.response.body), ['message']);
  const { token } = await requestToken();
  assert.notEqual(token, first.token);
  await reset(first.token, 'Changed123').expect(400);
  const stored = await User.findById(id).select('+resetTokenHash +resetExpiresAt').lean();
  assert.equal(stored.resetTokenHash, createHash('sha256').update(token).digest('hex'));
  assert.ok(!JSON.stringify(stored).includes(token));
  assert.ok(stored.resetExpiresAt > Date.now() + 29 * 60000);
  assert.ok(stored.resetExpiresAt <= Date.now() + 30 * 60000);
  const profile = (await me(registered.body.token).expect(200)).body;
  for (const key of ['resetTokenHash', 'resetExpiresAt', 'password', 'sessionVersion']) {
    assert.ok(!(key in profile));
  }
  await reset(token, 'short').expect(400);
  await reset(token, 'A1' + 'ж'.repeat(36)).expect(400);
  await User.updateOne({ _id: id }, { resetExpiresAt: new Date(Date.now() - 1000) });
  await reset(token, 'Changed123').expect(400);
  await login('Original123').expect(200);
  const newest = await requestToken();
  const responses = await Promise.all([
    reset(newest.token, 'Changed123'),
    reset(newest.token, 'Changed123'),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 400]);
  await reset(newest.token, 'ChangedAgain456').expect(400);
  await login('Original123').expect(401);
  await me(legacy).expect(401);
  await me(registered.body.token).expect(401);
  const activeSession = (await login('Changed123').expect(200)).body;
  await me(activeSession.token).expect(200);
  const updated = await User.findById(id).select(
    '+resetTokenHash +resetExpiresAt +sessionVersion +password',
  );
  assert.equal(updated.resetTokenHash, undefined);
  assert.equal(updated.resetExpiresAt, undefined);
  assert.equal(updated.sessionVersion, 1);
  assert.notEqual(updated.password, 'Changed123');
});

test('Недостапна е-пошта, проверка на внес и ограничување на повторени барања', async (t) => {
  await User.create({
    name: 'Тест',
    surname: 'Патник',
    email: 'mailfail@example.test',
    password: 'test-only',
  });
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async () => {
      throw new Error('offline');
    },
  }));
  const warning = t.mock.method(console, 'warn', () => {});
  process.env.SMTP_ENABLED = 'true';
  t.after(() => {
    process.env.SMTP_ENABLED = 'false';
  });
  await forgot('mailfail@example.test').expect(200);
  assert.equal(warning.mock.callCount(), 1);
  await forgot('invalid').expect(400);
  await reset('wrong-token', 'Changed123').expect(400);
  await request(app).post('/api/auth/reset-password').send({ password: 'Changed123' }).expect(400);
  // Со различни адреси и токени од ист клиент се проверуваат двете независни ограничувања по IP.
  let forgotStatus;
  for (let n = 0; n < 7 && forgotStatus !== 429; n++)
    forgotStatus = (await forgot('unknown' + n + '@example.test')).status;
  assert.equal(forgotStatus, 429);
  let resetStatus;
  for (let n = 0; n < 16 && resetStatus !== 429; n++)
    resetStatus = (await reset(n.toString(16).padStart(64, '0'), 'Changed123')).status;
  assert.equal(resetStatus, 429);
});
