import { test, expect } from '@playwright/test';
test('Создавање и објавување патување, планирање, буџет, коментирање, бришење и приказ на телефон', async ({
  page,
}, testInfo) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Следната авантура/ })).toBeVisible();
  await expect(page.locator('.trip-card').first()).toBeVisible();
  await page.goto('/register');
  await page.getByLabel('Име', { exact: true }).fill('Тест');
  await page.getByLabel('Презиме', { exact: true }).fill('Патник');
  await page
    .getByLabel('Е-пошта')
    .fill(`trip-${testInfo.project.name.toLowerCase()}-${Date.now()}@example.com`);
  await page.getByLabel('Лозинка', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Регистрирај се' }).click();
  await expect(page).toHaveURL(/my-trips/);
  await page.goto('/trips/new');
  await page.getByLabel('Наслов на патувањето').fill('Моја тест патека');
  await page.getByLabel('Главна дестинација', { exact: false }).fill('Ohrid');
  await page.getByLabel('Планиран буџет').fill('250');
  await page.getByLabel('Почетен датум', { exact: true }).fill('2027-06-01');
  await page.getByLabel('Краен датум', { exact: true }).fill('2027-06-04');
  await page.getByLabel('За ова патување').fill('План за убав викенд покрај езерото.');
  await page.getByLabel('Град', { exact: true }).fill('Охрид');
  await page.getByLabel('Место', { exact: true }).fill('Канео');
  await page.getByRole('button', { name: 'Додај станица' }).click();
  await page.getByLabel('Град', { exact: true }).nth(1).fill('Струга');
  await page.getByLabel('Место', { exact: true }).nth(1).fill('Чаршија');
  await page.getByLabel('Кој може да го види патувањето?').selectOption('public');
  await page.getByRole('button', { name: 'Зачувај и објави' }).click();
  await expect(page.getByRole('heading', { name: 'Моја тест патека' })).toBeVisible();
  const tripUrl = page.url();
  await expect(page.locator('.route-list li')).toHaveCount(2);
  await expect(page.getByRole('link', { name: /Отвори рута во Google Maps/ })).toHaveAttribute(
    'href',
    /origin=.*destination=/,
  );
  await page.getByRole('button', { name: 'Активност', exact: true }).click();
  await page.getByLabel('Наслов', { exact: true }).fill('Прошетка');
  await page.getByRole('button', { name: 'Зачувај', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Прошетка', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Буџет и трошоци' }).click();
  await page.getByRole('button', { name: 'Трошок', exact: true }).click();
  await page.getByLabel('Наслов', { exact: true }).fill('Ручек');
  await page.getByLabel('Износ (€)').fill('30');
  await page.getByRole('button', { name: 'Зачувај', exact: true }).click();
  await expect(page.locator('.expense-row').getByText('Ручек', { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /Распределба на трошоци/ })).toBeVisible();
  await page.getByRole('tab', { name: /Коментари/ }).click();
  await page.getByRole('button', { name: 'Коментар', exact: true }).click();
  await page.getByLabel('Коментар', { exact: true }).fill('Сè е подготвено за патување.');
  await page.getByRole('button', { name: 'Зачувај', exact: true }).click();
  await expect(page.getByText('Сè е подготвено за патување.', { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Моја тест патека' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: `tmp/screenshots/${testInfo.project.name}-mobile.png`,
    fullPage: true,
  });
  await page.getByRole('link', { name: 'Уреди', exact: true }).click();
  await page.getByLabel('Наслов на патувањето').fill('Моја изменета патека');
  await page.getByRole('button', { name: 'Зачувај и објави' }).click();
  await expect(page.getByRole('heading', { name: 'Моја изменета патека' })).toBeVisible();
  await page.getByRole('button', { name: 'Избриши патување', exact: true }).click();
  await page.getByRole('button', { name: 'Откажи', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Моја изменета патека' })).toBeVisible();
  await page.getByRole('button', { name: 'Избриши патување', exact: true }).click();
  await page.getByRole('button', { name: 'Да, избриши', exact: true }).click();
  await expect(page).toHaveURL(/my-trips/);
  await page.goto(tripUrl);
  await expect(page.getByRole('alert')).toContainText('не е пронајдено');
  expect(errors).toEqual([]);
});
test('Пребарување како гостин, историја на прелистувачот и приспособлив приказ на почетната страница', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('.trip-card')).toHaveCount(3);
  await page.getByRole('textbox', { name: 'Пребарај патувања' }).fill('Rome');
  await page.getByRole('button', { name: 'Пребарај', exact: true }).click();
  await expect(page.locator('.trip-card')).toHaveCount(1);
  await page.locator('.trip-card').click();
  await expect(page.getByRole('heading', { name: 'Низ улиците на Рим' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Уреди', exact: true })).toHaveCount(0);
  await page.goBack();
  await expect(page.locator('.trip-card')).toHaveCount(1);
  await page.goto('/');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: `tmp/screenshots/${testInfo.project.name}-desktop.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Отвори мени' }).click();
  await expect(page.getByRole('link', { name: 'Временска прогноза', exact: true })).toBeVisible();
  await page.screenshot({
    path: `tmp/screenshots/${testInfo.project.name}-home-mobile.png`,
    fullPage: true,
  });
});
