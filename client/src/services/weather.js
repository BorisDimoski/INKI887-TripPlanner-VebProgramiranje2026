import { api } from './api.js';
// encodeURIComponent го подготвува името на градот за URL, вклучително и празните места. Серверот ја презема прогнозата од Open-Meteo.
export const weatherService = {
  forecast: (city) => api(`/weather?city=${encodeURIComponent(city)}`),
};
