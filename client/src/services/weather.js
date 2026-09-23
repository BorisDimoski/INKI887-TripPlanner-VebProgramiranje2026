import { api } from './api.js';
// The server contacts Open-Meteo; this service keeps the external-data flow separate.
export const weatherService = {
  forecast: (city) => api(`/weather?city=${encodeURIComponent(city)}`),
};
