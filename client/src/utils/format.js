// Датумот се чита во UTC за локалната временска зона да не го промени денот. Месецот се прикажува со македонска кратенка.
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
// Износите се прикажуваат во евра со македонски формат за броеви и валута.
export const formatMoney = (value) =>
  new Intl.NumberFormat('mk-MK', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
// Во траењето на патувањето се вклучува и последниот ден. Патување со ист почетен и краен датум трае еден ден.
export const tripDays = (start, end) =>
  Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
// Картичката прикажува скратен опис. Целиот текст останува достапен во деталите.
export const shorten = (text = '', limit = 100) =>
  text.length > limit ? `${text.slice(0, limit).trim()}…` : text;
// Се спојуваат само пополнетите делови од името за да нема вишок празно место.
export const fullName = (user) => [user?.name, user?.surname].filter(Boolean).join(' ');
// Ознаките од податоците се претвораат во македонски називи, на пример stay во „Сместување“.
export const categoryLabel = (key) =>
  ({
    visit: 'Разгледување',
    food: 'Храна',
    transport: 'Превоз',
    stay: 'Сместување',
    other: 'Друго',
  })[key] || key;
// Просекот е збирот на оцените поделен со нивниот број. Ако нема оценки, се прикажува цртичка.
export const averageRating = (ratings) =>
  ratings.length ? (ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length).toFixed(1) : '—';
// За една станица се создава врска за пребарување на место. За повеќе станици се создава маршрута од првата до последната.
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
  // Меѓустаниците одат во врската по истиот редослед по кој ги внел патникот.
  if (places.length > 2) params.set('waypoints', places.slice(1, -1).join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
}
