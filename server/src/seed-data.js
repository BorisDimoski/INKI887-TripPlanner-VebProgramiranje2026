import bcrypt from 'bcryptjs';
import { User, Trip, Activity, Expense, Comment, Rating } from './models.js';
import { fail } from './validation.js';

// Алатката за празнење ги опфаќа и сликите вградени во документите.
export async function clearDatabase() {
  for (const model of [Rating, Comment, Expense, Activity, Trip, User]) await model.deleteMany({});
}
// Почетните податоци се внесуваат откако ќе се провери дека нема сметки или патувања.
export async function seedDatabase() {
  if ((await User.exists({})) || (await Trip.exists({})))
    throw fail(409, 'Базата не е празна. Почетните податоци не се внесени.');
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8)
    throw fail(400, 'Поставете ADMIN_PASSWORD во server/.env (најмалку 8 знаци).');
  const admin = await User.create({
    name: 'Патека',
    surname: 'Администратор',
    email: process.env.ADMIN_EMAIL || 'admin@pateka.local',
    password: await bcrypt.hash(password, 12),
    role: 'admin',
  });
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 7);
  const startDate = tomorrow.toISOString().slice(0, 10);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 3);
  const endDate = tomorrow.toISOString().slice(0, 10);
  const data = [
    {
      title: 'Викенд покрај Охридското Езеро',
      destination: 'Ohrid',
      cover: 'lake',
      budget: 250,
      description: 'Тивки утра покрај езерото, прошетка низ стариот град и зајдисонце кај Канео.',
    },
    {
      title: 'Низ улиците на Рим',
      destination: 'Rome',
      cover: 'city',
      budget: 700,
      description: 'Неколку дена исполнети со историја, мали плоштади и добра италијанска храна.',
    },
    {
      title: 'Свеж воздух во Доломитите',
      destination: 'Bolzano',
      cover: 'mountain',
      budget: 480,
      description: 'Планински патеки, прекрасни погледи и време за одмор во природа.',
    },
  ];
  const trips = await Trip.create(
    data.map((t) => ({
      ...t,
      stops: [{ city: t.destination, place: 'Центар' }],
      owner: admin._id,
      visibility: 'public',
      startDate,
      endDate,
    })),
  );
  await Activity.create([
    {
      trip: trips[0]._id,
      title: 'Прошетка до Канео',
      date: startDate,
      time: '10:00',
      category: 'visit',
      notes: 'Понеси фотоапарат и удобни обувки.',
    },
    {
      trip: trips[0]._id,
      title: 'Ручек покрај езерото',
      date: startDate,
      time: '13:30',
      category: 'food',
    },
  ]);
  await Expense.create([
    { trip: trips[0]._id, title: 'Сместување — 3 ноќевања', amount: 120, category: 'stay' },
    { trip: trips[0]._id, title: 'Автобуски билети', amount: 30, category: 'transport' },
    { trip: trips[0]._id, title: 'Ручек', amount: 18, category: 'food' },
  ]);
  await Comment.create({
    trip: trips[0]._id,
    author: admin._id,
    text: 'Совет: прошетката до Канео е особено убава пред зајдисонце.',
  });
  return { message: 'Почетните податоци се успешно внесени.' };
}
