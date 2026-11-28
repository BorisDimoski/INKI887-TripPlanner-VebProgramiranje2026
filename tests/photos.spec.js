import { test, expect } from '@playwright/test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import sharp from 'sharp';

// Секој прелистувач добива привремена база и слободен порт, независно од апликацијата на localhost.
test('Прикачување фотографии и назначување администратор од профил', async ({ page, request }) => {
  process.env.SMTP_ENABLED = 'false';
  process.env.JWT_SECRET = 'photo-browser-test-secret-over-32-characters';
  const { app } = await import('../server/src/app.js');
  const { User } = await import('../server/src/models.js');
  const mongo = await MongoMemoryServer.create();
  let server;
  try {
    await mongoose.connect(mongo.getUri());
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    async function register(name) {
      const res = await request.post(base + '/api/auth/register', {
        data: {
          name,
          surname: 'Патник',
          email: name + '@example.com',
          password: 'Photo12345',
        },
      });
      expect(res.status()).toBe(201);
      return res.json();
    }
    const admin = await register('Admin');
    const other = await register('Reader');
    await User.updateOne({ _id: admin.user._id }, { role: 'admin' });
    await page.addInitScript((token) => sessionStorage.setItem('pateka-token', token), admin.token);
    const png = {
      name: 'lake.png',
      mimeType: 'image/png',
      buffer: await sharp({
        create: { width: 48, height: 48, channels: 3, background: 'blue' },
      })
        .png()
        .toBuffer(),
    };
    await page.goto(base + '/profile');
    await page.getByLabel(/Избери профилна фотографија/).setInputFiles(png);
    await expect(page.getByAltText('Профилна фотографија')).toBeVisible();
    const res = await request.post(base + '/api/trips', {
      headers: { Authorization: 'Bearer ' + admin.token },
      data: {
        title: 'Викенд со слики',
        destination: 'Охрид',
        budget: 150,
        cover: 'lake',
        visibility: 'public',
        startDate: '2027-06-01',
        endDate: '2027-06-02',
        stops: [{ city: 'Охрид', place: 'Канео' }],
      },
    });
    expect(res.status()).toBe(201);
    await page.goto(base + '/trips/' + (await res.json())._id);
    await page.getByLabel(/Додај фотографија/).setInputFiles(png);
    await expect(page.getByAltText('Фотографија од патувањето 1')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Отстрани фотографија 1' }).click();
    await expect(page.getByAltText('Фотографија од патувањето 1')).toHaveCount(0);
    await page.goto(base + '/admin');
    await page.getByRole('link', { name: 'Reader Патник' }).click();
    await page.getByRole('button', { name: 'Назначи за администратор' }).click();
    await page.getByRole('button', { name: 'Потврди назначување' }).click();
    await expect(page.locator('dd').last()).toHaveText('Администратор');
    expect((await User.findById(other.user._id)).role).toBe('admin');
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  }
});
