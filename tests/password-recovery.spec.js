import { test, expect } from '@playwright/test';

test('Обновување на заборавена лозинка преку врската испратена по е-пошта', async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const email = `recovery-${testInfo.project.name.toLowerCase()}-${Date.now()}@pateka.test`;
  const oldPassword = 'InitialTrip123!';
  const newPassword = 'ChangedTrip456!';
  const registration = await request.post('/api/auth/register', {
    data: { name: 'Патник', surname: 'Тест', email, password: oldPassword },
  });
  expect(registration.status()).toBe(201);
  const { token: originalSession } = await registration.json();

  await page.goto('/login');
  await page.getByRole('link', { name: 'Ја заборави лозинката?' }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByLabel('Е-пошта').fill(email);
  await page.getByRole('button', { name: 'Испрати врска' }).click();
  await expect(page.getByRole('status')).toContainText('Ако постои сметка');

  // Врската се чита од пристигнатата порака, исто како што би ја отворил корисникот.
  let resetLink;
  await expect.poll(async () => {
    const inbox = await request.get(`/__test/inbox/${encodeURIComponent(email)}`);
    const messages = await inbox.json();
    const lines = messages.flatMap((message) => message.split(/\r?\n/));
    resetLink = lines.find((line) => line.includes('/reset-password#token='));
    return Boolean(resetLink);
  }).toBe(true);
  expect(new URL(resetLink).origin).toBe(baseURL);
  await page.goto(resetLink);
  await expect(page.getByRole('heading', { name: 'Нова лозинка' })).toBeVisible();
  const password = page.getByLabel('Нова лозинка', { exact: true });
  const confirmation = page.getByLabel('Потврди ја новата лозинка');
  const save = page.getByRole('button', { name: 'Зачувај нова лозинка' });
  const longPassword = 'A1' + 'ж'.repeat(36);
  await password.fill(longPassword);
  await confirmation.fill(longPassword);
  await save.click();
  await expect(page.getByRole('alert')).toContainText('72 бајти');
  await password.fill(newPassword);
  await confirmation.fill(oldPassword);
  await save.click();
  await expect(page.getByRole('alert')).toContainText('не се совпаѓаат');
  await confirmation.fill(newPassword);
  await save.click();
  await expect(page.getByRole('status')).toContainText('Лозинката е променета');
  await expect(page).toHaveURL(/\/reset-password$/);

  // Стариот JWT, старата лозинка и веќе искористената врска повеќе не важат.
  const session = await request.get('/api/auth/me', {
    headers: { Authorization: `Bearer ${originalSession}` },
  });
  expect(session.status()).toBe(401);
  await page.goto(resetLink);
  await password.fill(oldPassword);
  await confirmation.fill(oldPassword);
  await save.click();
  await expect(page.getByRole('alert')).toContainText('неважечки или истечен');
  await page.getByRole('link', { name: 'Назад на најава' }).click();
  await page.getByLabel('Е-пошта').fill(email);
  await page.getByLabel('Лозинка', { exact: true }).fill(oldPassword);
  await page.getByRole('button', { name: 'Најави се' }).click();
  await expect(page.getByRole('alert')).toContainText('Неточна');
  await page.getByLabel('Лозинка', { exact: true }).fill(newPassword);
  await page.getByRole('button', { name: 'Најави се' }).click();
  await expect(page).toHaveURL(/\/my-trips$/);
});
