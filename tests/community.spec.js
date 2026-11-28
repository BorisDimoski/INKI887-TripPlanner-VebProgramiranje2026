import { test, expect } from '@playwright/test';
test('Оценки од корисниците, временска прогноза и администраторска модерација', async ({
  page,
}, testInfo) => {
  const email = `community-${testInfo.project.name.toLowerCase()}-${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Име', { exact: true }).fill('Модерација');
  await page.getByLabel('Презиме', { exact: true }).fill('Тест');
  await page.getByLabel('Е-пошта').fill(email);
  await page.getByLabel('Лозинка', { exact: true }).fill('Password123!');
  await page.getByRole('button', { name: 'Регистрирај се' }).click();
  await expect(page).toHaveURL(/my-trips/);
  await page.goto('/');
  await page.locator('.trip-card').filter({ hasText: 'Викенд покрај' }).click();
  await page.getByRole('tab', { name: /Коментари/ }).click();
  await page.getByRole('button', { name: 'Оцени со 4', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Отстрани ја мојата оценка' })).toBeVisible();
  await page.getByRole('button', { name: 'Оцени со 5', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Оцени со 5', exact: true })).toHaveClass(/chosen/);
  await page.getByRole('button', { name: 'Отстрани ја мојата оценка' }).click();
  await page.getByRole('button', { name: 'Да, избриши', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Отстрани ја мојата оценка' })).toHaveCount(0);
  await page.route('**/api/weather?*', (route) =>
    route.fulfill({
      json: {
        place: { name: 'Ohrid', country: 'North Macedonia' },
        daily: {
          time: ['2027-06-01'],
          temperature_2m_max: [25],
          temperature_2m_min: [15],
          precipitation_probability_max: [10],
        },
      },
    }),
  );
  await page.goto('/weather');
  await page.getByRole('textbox', { name: 'Град за временска прогноза' }).fill('Ohrid');
  await page.getByRole('button', { name: 'Провери', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ohrid, North Macedonia' })).toBeVisible();
  await expect(page.locator('.weather-day')).toHaveCount(1);
  await page.getByRole('button', { name: 'Одјави се', exact: true }).click();
  await page.goto('/login');
  await page.getByLabel('Е-пошта').fill('admin@pateka.test');
  await page.getByLabel('Лозинка', { exact: true }).fill('PreviewAdmin123!');
  await page.getByRole('button', { name: 'Најави се', exact: true }).click();
  await expect(page).toHaveURL(/my-trips/);
  await page.goto('/admin');
  const row = page.getByRole('row').filter({ hasText: email });
  await row.getByRole('button', { name: /Уреди/ }).click();
  await page.getByLabel('Име', { exact: true }).fill('Променето');
  await page.getByRole('button', { name: 'Зачувај', exact: true }).click();
  await expect(row).toContainText('Променето Тест');
  await row.getByRole('button', { name: /Избриши/ }).click();
  await page.getByRole('button', { name: 'Да, избриши', exact: true }).click();
  await expect(row).toHaveCount(0);
});
