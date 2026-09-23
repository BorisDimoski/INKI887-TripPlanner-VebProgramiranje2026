import { User, Trip, Activity, Expense, Comment, Rating } from '../models/index.js';
const base = import.meta.env.VITE_API_URL || '';
export async function api(
  path,
  { method = 'GET', body, headers = {}, anonymous = false, signal } = {},
) {
  const token = anonymous ? null : sessionStorage.getItem('pateka-token');
  let response;
  try {
    response = await fetch(`${base}/api${path}`, {
      method,
      signal,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Нема врска со серверот. Проверете дали backend и MongoDB се вклучени.');
  }
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 401 && token) {
      sessionStorage.removeItem('pateka-token');
      window.dispatchEvent(new Event('pateka-logout'));
    }
    throw new Error(data.message || 'Барањето не успеа.');
  }
  return data;
}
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
export const userService = { me: async () => new User(await api('/auth/me')) };
