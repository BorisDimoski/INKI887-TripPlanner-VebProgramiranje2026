import { User, Trip, Activity, Expense, Comment, Rating } from '../models/index.js';
// Со празна основна адреса барањата одат на /api на истиот домен. Во развој Vite ги препраќа до Express.
const base = import.meta.env.VITE_API_URL || '';
export async function api(
  path,
  { method = 'GET', body, headers = {}, anonymous = false, signal } = {},
) {
  // Анонимните барања се испраќаат без токен. Кога има зачуван токен, останатите барања го вклучуваат во заглавието Authorization.
  const token = anonymous ? null : sessionStorage.getItem('pateka-token');
  let response;
  try {
    // fetch ги поврзува страниците со Express. Сите API-патеки започнуваат со /api.
    response = await fetch(`${base}/api${path}`, {
      method,
      signal,
      headers: {
        ...(body ? { 'Content-Type': body instanceof Blob ? body.type : 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      // Избраната датотека патува како бинарно тело. Формите со текст остануваат JSON.
      body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    // Прекинато пребарување е очекувано кога корисникот веднаш ќе започне ново.
    if (error.name === 'AbortError') throw error;
    throw new Error('Нема врска со серверот. Проверете дали backend и MongoDB се вклучени.');
  }
  // Одговорот 204 значи дека дејството успеало и нема тело за читање.
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) {
    // Одговорот 401 за испратен токен ја завршува сесијата. Настанот pateka-logout го известува AuthProvider за промената.
    if (response.status === 401 && token) {
      sessionStorage.removeItem('pateka-token');
      window.dispatchEvent(new Event('pateka-logout'));
    }
    throw new Error(data.message || 'Барањето не успеа.');
  }
  return data;
}
// list враќа низа патувања. detail го враќа избраното патување заедно со неговите активности, трошоци, коментари и оценки.
export const tripService = {
  list: async (query = '', signal) =>
    (await api(`/trips${query}`, { signal })).map((t) => new Trip(t)),
  detail: async (id) => {
    const d = await api(`/trips/${id}`);
    return {
      trip: new Trip(d.trip),
      activities: d.activities.map((a) => new Activity(a)),
      expenses: d.expenses.map((e) => new Expense(e)),
      comments: d.comments.map((c) => new Comment(c)),
      ratings: d.ratings.map((r) => new Rating(r)),
    };
  },
};
// /auth/me го враќа профилот на корисникот идентификуван со тековниот токен.
export const userService = { me: async () => new User(await api('/auth/me')) };
