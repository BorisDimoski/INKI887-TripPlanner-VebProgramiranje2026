import { z } from 'zod';
const text = (min, max) => z.string().trim().min(min).max(max);
const email = text(3, 150).email().toLowerCase();
// Истите правила важат за нова сметка и за нова лозинка. bcrypt обработува најмногу 72 бајти.
const newPassword = z
  .string()
  .min(8)
  .max(72)
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Лозинката мора да содржи буква и број.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Лозинката е подолга од 72 бајти.');
// Освен форматот, се проверува дали наведениот календарски датум навистина постои.
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) => !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
    'Невалиден датум.',
  );
export const schemas = {
  register: z.object({
    name: text(2, 60),
    surname: text(2, 60),
    email,
    password: newPassword,
  }),
  login: z.object({
    email,
    password: z.string().min(1).max(72),
  }),
  forgotPassword: z.object({ email }),
  resetPassword: z.object({ token: z.string().regex(/^[0-9a-f]{64}$/), password: newPassword }),
  trip: z
    .object({
      title: text(3, 100),
      destination: text(2, 100),
      description: z.string().trim().max(1500).default(''),
      startDate: date,
      endDate: date,
      budget: z.number().finite().min(0).max(1000000),
      visibility: z.enum(['public', 'private']),
      cover: z.enum(['lake', 'city', 'mountain']),
      stops: z
        .array(z.object({ city: text(2, 100), place: text(2, 120) }))
        .min(1)
        .max(10),
    })
    .refine((v) => v.endDate >= v.startDate, {
      message: 'Крајниот датум мора да биде по почетниот.',
      path: ['endDate'],
    }),
  activity: z.object({
    title: text(2, 120),
    date,
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    category: z.enum(['visit', 'food', 'transport', 'stay']),
    notes: z.string().trim().max(500).default(''),
  }),
  expense: z.object({
    title: text(2, 120),
    amount: z.number().finite().min(0.01).max(1000000),
    category: z.enum(['food', 'transport', 'stay', 'other']),
  }),
  comment: z.object({ text: text(2, 500) }),
  user: z.object({ name: text(2, 60), surname: text(2, 60), role: z.enum(['user', 'admin']) }),
  rating: z.object({ value: z.number().int().min(1).max(5) }),
};
// Само проверените и нормализирани полиња од барањето стигнуваат до контролерот.
export const validate = (name) => (req, res, next) => {
  const result = schemas[name].safeParse(req.body);
  if (!result.success)
    return res
      .status(400)
      .json({ message: 'Проверете ги внесените податоци.', errors: result.error.flatten() });
  req.body = result.data;
  next();
};
export const fail = (status, message) => Object.assign(new Error(message), { status });
