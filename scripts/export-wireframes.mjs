// Алатката ги зачувува демо-страниците како самостојни статични HTML-маски.
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile, cp } from 'node:fs/promises';
const base = 'http://127.0.0.1:5000';
await mkdir('wireframes', { recursive: true });
await cp('client/public/images', 'wireframes/images', { recursive: true });
await writeFile('wireframes/styles.css', await readFile('client/src/styles.css', 'utf8'));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
async function capture(name) {
  await page.waitForTimeout(250);
  const body = await page.locator('body').evaluate((element) => {
    const copy = element.cloneNode(true);
    const originals = element.querySelectorAll('input, textarea, select');
    copy.querySelectorAll('input, textarea, select').forEach((field, i) => {
      const original = originals[i];
      if (field.tagName === 'TEXTAREA') field.textContent = original.value;
      else if (field.tagName === 'SELECT') {
        [...field.options].forEach((option, j) => option.toggleAttribute('selected', original.options[j].selected));
      } else {
        field.setAttribute('value', original.type === 'password' ? '' : original.value);
        field.toggleAttribute('checked', original.checked);
      }
    });
    copy.querySelectorAll('button').forEach(button => button.setAttribute('type', 'button'));
    const routes = { '/': 'explore', '/login': 'login', '/register': 'register', '/weather': 'weather', '/my-trips': 'my-trips', '/trips/new': 'trip-new', '/admin': 'admin', '/db': 'database', '/profile': 'profile' };
    copy.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (href.startsWith('/admin/profiles/')) link.setAttribute('href', 'admin-profile.html');
      else if (routes[href]) link.setAttribute('href', `${routes[href]}.html`);
      else if (/^\/trips\/.+\/edit$/.test(href)) link.setAttribute('href', 'trip-edit.html');
      else if (/^\/trips\//.test(href)) link.setAttribute('href', 'trip-detail.html');
    });
    return copy.innerHTML;
  });
  const clean = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replaceAll('src="/images/', 'src="images/');
  await writeFile(
    `wireframes/${name}.html`,
    `<!doctype html><html lang="mk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Патека — ${name} (статична маска)</title><link rel="stylesheet" href="styles.css"><style>.mask-note{padding:10px 20px;background:#f1e9cf;text-align:center;font:12px Arial;color:#665d40}.mask-note a{text-decoration:underline}dialog[open]{position:fixed;top:50%;left:50%;margin:0;transform:translate(-50%,-50%);z-index:30;box-shadow:0 0 0 100vmax #173e3570}.tab-content:not(.active){display:none}</style></head><body><div class="mask-note">Статична HTML маска со фиксни пример-податоци. Формите не зачувуваат. <a href="index.html">Сите маски</a></div>${clean}</body></html>`,
  );
}
const pages = [];
async function visit(path, name, title) {
  await page.goto(base + path);
  await page.getByRole('heading', { name: title, exact: true }).waitFor();
  await capture(name);
  pages.push(name);
}
try {
  await page.goto(base);
  await page.locator('.trip-card').first().waitFor();
  await capture('explore');
  pages.push('explore');
  await visit('/login', 'login', 'Убаво е што си тука.');
  await visit('/register', 'register', 'Создај сметка');
  await page.goto(base + '/?q=Ohrid');
  await page.locator('.trip-card').first().waitFor();
  await capture('search');
  pages.push('search');
  const trips = await (await fetch(base + '/api/trips')).json();
  const trip = trips.find((t) => t.destination === 'Ohrid');
  await page.goto(`${base}/trips/${trip._id}`);
  await page.getByRole('heading', { name: trip.title, exact: true }).waitFor();
  await capture('trip-detail');
  pages.push('trip-detail');
  await page.getByRole('tab', { name: 'Буџет и трошоци' }).click();
  await capture('budget');
  pages.push('budget');
  await page.getByRole('tab', { name: /Коментари/ }).click();
  await capture('comments-ratings');
  pages.push('comments-ratings');
  await visit('/weather', 'weather', 'Какво време нè очекува?');
  await page.goto(base + '/login');
  await page.getByLabel('Е-пошта').fill('admin@pateka.test');
  await page.getByLabel('Лозинка', { exact: true }).fill('PreviewAdmin123!');
  await page.getByRole('button', { name: 'Најави се', exact: true }).click();
  await page.waitForURL('**/my-trips');
  await page.locator('.trip-card').first().waitFor();
  await capture('my-trips');
  pages.push('my-trips');
  await visit('/trips/new', 'trip-new', 'Каде ќе одиш следно?');
  await visit(`/trips/${trip._id}/edit`, 'trip-edit', 'Уреди ја твојата патека');
  await page.goto(`${base}/trips/${trip._id}`);
  await page.getByRole('heading', { name: trip.title, exact: true }).waitFor();
  await page.getByRole('button', { name: 'Активност', exact: true }).click();
  await capture('activity-form');
  pages.push('activity-form');
  await page.getByRole('button', { name: 'Затвори' }).click();
  await page.getByRole('tab', { name: 'Буџет и трошоци' }).click();
  await page.getByRole('button', { name: 'Трошок', exact: true }).click();
  await capture('expense-form');
  pages.push('expense-form');
  await page.getByRole('button', { name: 'Затвори' }).click();
  await page.getByRole('button', { name: 'Избриши патување', exact: true }).click();
  await capture('trip-delete');
  pages.push('trip-delete');
  await visit('/admin', 'admin', 'Управување со заедницата');
  await page.locator('tbody a').first().click();
  await page.locator('.profile-panel').waitFor();
  await capture('admin-profile');
  pages.push('admin-profile');
  await visit('/profile', 'profile', 'Патека Администратор');
  await visit('/db', 'database', 'База на податоци');
  await writeFile(
    'wireframes/index.html',
    `<!doctype html><html lang="mk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="styles.css"><title>Патека — HTML маски</title><main class="container narrow"><div class="page-title"><div><h1>Патека — статични HTML маски</h1><p>Фиксни податоци за Дел 1 од задачата. Дејствата и формите се само визуелен приказ.</p></div></div><section class="panel"><ul>${pages.map((p) => `<li style="padding:10px"><a href="${p}.html">${p}</a></li>`).join('')}</ul></section></main></html>`,
  );
  console.log(`Exported ${pages.length} static HTML screens.`);
} finally {
  await browser.close();
}
