import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, ArrowDown, Plus, Trash2, MapPin } from 'lucide-react';
import { Trip } from '../models/index.js';
import { api, tripService } from '../services/api.js';
import { ErrorMessage, Field, Loading, Cover, PageTitle } from '../components/UI.jsx';
export default function TripForm() {
  // Формата служи и за ново патување и за уредување. Адресата за уредување го содржи id на постојното патување.
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(new Trip());
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // При уредување се вчитува постојниот план. Полињата за датум го користат само делот во формат ГГГГ-ММ-ДД.
    if (id)
      tripService
        .detail(id)
        .then((d) =>
          setTrip({
            ...d.trip,
            startDate: d.trip.startDate.slice(0, 10),
            endDate: d.trip.endDate.slice(0, 10),
          }),
        )
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
  }, [id]);
  // Се менува само полето со име key во копија од планот. Внесот останува во формата до зачувувањето.
  const set = (key, value) => setTrip((t) => ({ ...t, [key]: value }));
  // Индексот ја одредува станицата на која се менува градот или местото.
  function stop(index, key, value) {
    set(
      'stops',
      trip.stops.map((s, i) => (i === index ? { ...s, [key]: value } : s)),
    );
  }
  // Две соседни станици ги разменуваат позициите во копија од низата. Новиот редослед се користи и за маршрутата во Google Maps.
  function move(index, direction) {
    const stops = [...trip.stops];
    [stops[index], stops[index + direction]] = [stops[index + direction], stops[index]];
    set('stops', stops);
  }
  async function submit(e) {
    e.preventDefault();
    // Почетниот и крајниот датум може да се исти. Ако крајниот е порано, формата прикажува грешка и го прекинува зачувувањето.
    if (trip.endDate < trip.startDate) {
      setError('Крајниот датум мора да биде по почетниот.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      // Буџетот се испраќа како број. По успешно зачувување се отвора патувањето со идентификаторот од одговорот.
      const saved = await api(id ? `/trips/${id}` : '/trips', {
        method: id ? 'PUT' : 'POST',
        body: { ...trip, budget: Number(trip.budget) },
      });
      navigate(`/trips/${saved._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Loading />;
  return (
    <div className="container narrow">
      <Link className="back-link" to={id ? `/trips/${id}` : '/my-trips'}>
        <ArrowLeft size={16} /> Назад
      </Link>
      <PageTitle
        eyebrow="ЕДНО МЕСТО Е САМО ПОЧЕТОК"
        title={id ? 'Уреди ја твојата патека' : 'Каде ќе одиш следно?'}
      >
        Додај ги местата по редослед и направи план по твоја мерка.
      </PageTitle>
      <ErrorMessage>{error}</ErrorMessage>
      <form onSubmit={submit} className="trip-form">
        <section className="panel">
          <h2>
            <span className="step">01</span> Основни информации
          </h2>
          <Field label="Наслов на патувањето">
            <input
              required
              minLength={3}
              maxLength={100}
              value={trip.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Пр. Еден викенд во Охрид"
            />
          </Field>
          <div className="form-row">
            <Field
              label="Главна дестинација"
              hint="За временската прогноза користи име на град, пр. Ohrid."
            >
              <input
                required
                minLength={2}
                maxLength={100}
                value={trip.destination}
                onChange={(e) => set('destination', e.target.value)}
                placeholder="Ohrid"
              />
            </Field>
            <Field label="Планиран буџет (€)">
              <input
                type="number"
                required
                min="0"
                max="1000000"
                step="0.01"
                value={trip.budget}
                onChange={(e) => set('budget', e.target.value)}
              />
            </Field>
          </div>
          <div className="form-row">
            <Field label="Почетен датум">
              <input
                aria-label="Почетен датум"
                type="date"
                required
                value={trip.startDate}
                onChange={(e) => set('startDate', e.target.value)}
              />
            </Field>
            <Field label="Краен датум">
              <input
                aria-label="Краен датум"
                type="date"
                required
                min={trip.startDate || undefined}
                value={trip.endDate}
                onChange={(e) => set('endDate', e.target.value)}
              />
            </Field>
          </div>
          <Field label="За ова патување">
            <textarea
              maxLength={1500}
              rows={4}
              value={trip.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Што го прави ова патување посебно?"
            />
          </Field>
        </section>
        <section className="panel">
          <h2>
            <span className="step">02</span> Твојата маршрута
          </h2>
          <p className="subtle">
            Додавај градови и места едно по едно. Стрелките го менуваат редоследот.
          </p>
          <div className="stop-editor">
            {trip.stops.map((s, i) => (
              <div className="stop-edit" key={i}>
                <span className="stop-number">{i + 1}</span>
                <Field label="Град">
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={s.city}
                    onChange={(e) => stop(i, 'city', e.target.value)}
                    placeholder="Пр. Охрид"
                  />
                </Field>
                <Field label="Место">
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={s.place}
                    onChange={(e) => stop(i, 'place', e.target.value)}
                    placeholder="Пр. Канео"
                  />
                </Field>
                {/* Стрелките дозволуваат поместување само во границите на листата. Планот мора да задржи барем една станица. */}
                <div className="stop-buttons">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Помести станица ${i + 1} нагоре`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Помести станица ${i + 1} надолу`}
                    disabled={i === trip.stops.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-button danger-text"
                    aria-label={`Отстрани станица ${i + 1}`}
                    disabled={trip.stops.length === 1}
                    onClick={() =>
                      set(
                        'stops',
                        trip.stops.filter((_, n) => n !== i),
                      )
                    }
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="button secondary"
            disabled={trip.stops.length >= 10}
            onClick={() => set('stops', [...trip.stops, { city: '', place: '' }])}
          >
            <Plus size={17} /> Додај станица
          </button>
          <p className="hint">
            <MapPin size={14} /> До 10 станици. По зачувувањето можеш да ја отвориш маршрутата во
            Google Maps.
          </p>
        </section>
        <section className="panel">
          <h2>
            <span className="step">03</span> Изглед и објавување
          </h2>
          {/* Од трите илустрации се зачувува името на избраната. Полето под нив одредува дали планот ќе биде јавен или приватен. */}
          <div className="cover-options">
            {[
              ['lake', 'Покрај езеро'],
              ['city', 'Градска авантура'],
              ['mountain', 'Во природа'],
            ].map(([value, label]) => (
              <label
                className={trip.cover === value ? 'cover-option selected' : 'cover-option'}
                key={value}
              >
                <Cover type={value} />
                <span>
                  <input
                    type="radio"
                    name="cover"
                    value={value}
                    checked={trip.cover === value}
                    onChange={() => set('cover', value)}
                  />
                  {label}
                </span>
              </label>
            ))}
          </div>
          <Field label="Кој може да го види патувањето?">
            <select value={trip.visibility} onChange={(e) => set('visibility', e.target.value)}>
              <option value="private">Приватно — само јас и администраторот</option>
              <option value="public">Јавно — објави во заедницата</option>
            </select>
          </Field>
        </section>
        <div className="form-actions">
          <Link className="button secondary" to={id ? `/trips/${id}` : '/my-trips'}>
            Откажи
          </Link>
          <button className="button primary" disabled={busy}>
            {busy
              ? 'Се зачувува…'
              : trip.visibility === 'public'
                ? 'Зачувај и објави'
                : 'Зачувај патување'}
          </button>
        </div>
      </form>
    </div>
  );
}
