// Reusable transformations are the React equivalent of the assignment's pipes.
export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  const months = [
    'јан.',
    'фев.',
    'мар.',
    'апр.',
    'мај',
    'јун.',
    'јул.',
    'авг.',
    'сеп.',
    'окт.',
    'ное.',
    'дек.',
  ];
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};
export const formatMoney = (value) =>
  new Intl.NumberFormat('mk-MK', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
export const tripDays = (start, end) =>
  Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
export const shorten = (text = '', limit = 100) =>
  text.length > limit ? `${text.slice(0, limit).trim()}…` : text;
export const fullName = (user) => [user?.name, user?.surname].filter(Boolean).join(' ');
export const categoryLabel = (key) =>
  ({
    visit: 'Разгледување',
    food: 'Храна',
    transport: 'Превоз',
    stay: 'Сместување',
    other: 'Друго',
  })[key] || key;
export const averageRating = (ratings) =>
  ratings.length ? (ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length).toFixed(1) : '—';
export function mapsUrl(stops) {
  const places = stops.map((s) => `${s.place}, ${s.city}`);
  if (places.length === 1)
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(places[0])}`;
  const params = new URLSearchParams({
    api: '1',
    origin: places[0],
    destination: places.at(-1),
    travelmode: 'driving',
  });
  if (places.length > 2) params.set('waypoints', places.slice(1, -1).join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
}
