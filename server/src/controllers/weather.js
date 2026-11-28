import { fail } from '../validation.js';
// Ограниченото време за одговор спречува бескрајно чекање на надворешната услуга.
async function external(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    return await response.json();
  } catch {
    throw fail(502, 'Временската услуга моментално не е достапна. Обидете се повторно.');
  }
}
// Од името на градот прво се добиваат координати, а потоа седумдневна прогноза.
export async function weather(req, res) {
  const city = req.query.city;
  if (typeof city !== 'string' || city.trim().length < 2 || city.length > 100)
    throw fail(400, 'Внесете град со 2 до 100 знаци.');
  const locations = await external(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&language=en&format=json`,
  );
  const place = locations.results?.[0];
  if (!place) throw fail(404, 'Градот не е пронајден. Обидете се со латинично име.');
  const forecast = await external(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=7`,
  );
  res.json({ place: { name: place.name, country: place.country }, daily: forecast.daily });
}
