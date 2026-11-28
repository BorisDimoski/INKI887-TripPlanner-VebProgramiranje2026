import { useState } from 'react';
import { CloudSun, Droplets, Search } from 'lucide-react';
import { weatherService } from '../services/weather.js';
import { formatDate } from '../utils/format.js';
import { ErrorMessage, Loading, PageTitle } from '../components/UI.jsx';
// Истиот панел се прикажува во планот и на страницата за прогноза. Во планот полето за град ја презема дестинацијата.
export function WeatherPanel({ initialCity = '' }) {
  const [city, setCity] = useState(initialCity);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function search(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    // Со „Провери“ се отстранува старата прогноза додека се вчитуваат податоците за избраниот град.
    setData(null);
    try {
      setData(await weatherService.forecast(city));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="search-box weather-search" onSubmit={search}>
        <Search size={18} />
        <input
          aria-label="Град за временска прогноза"
          required
          minLength={2}
          maxLength={100}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Град, пр. Ohrid"
        />
        <button disabled={busy}>Провери</button>
      </form>
      <p className="hint">
        Прогноза за следните 7 дена, независно од датумите на твоето патување. За најдобри резултати
        внеси го градот на латиница.
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      {busy && <Loading />}
      {data && (
        <>
          <h3>
            {data.place.name}, {data.place.country}
          </h3>
          <div className="weather-grid">
            {/* Индексот i ги поврзува датумот, температурите и веројатноста за врнежи за истиот ден. */}
            {data.daily.time.map((day, i) => (
              <div className="weather-day" key={day}>
                <small>{formatDate(day)}</small>
                <CloudSun size={30} />
                <strong>
                  {Math.round(data.daily.temperature_2m_max[i])}°{' '}
                  <span>/ {Math.round(data.daily.temperature_2m_min[i])}°</span>
                </strong>
                <span>
                  <Droplets size={13} /> {data.daily.precipitation_probability_max[i] ?? '—'}%
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      <a className="attribution" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
        Временски податоци од Open-Meteo · CC BY 4.0 ↗
      </a>
    </>
  );
}
// Во главното мени овој екран го отвора панелот со празно поле за град.
export default function Weather() {
  return (
    <div className="container">
      <PageTitle eyebrow="ПОДГОТВИ СЕ ЗА ПАТ" title="Какво време нè очекува?">
        Провери ја прогнозата пред да го спакуваш ранецот.
      </PageTitle>
      <section className="panel">
        <WeatherPanel />
      </section>
    </div>
  );
}
