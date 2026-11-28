import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, MapPin, Route, Bookmark, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { tripService } from '../services/api.js';
import { TripCard, ErrorMessage, Empty, Loading, PageTitle } from '../components/UI.jsx';
export default function Explore({ mine = false }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  // input го содржи текстот во полето, а q во адресата го содржи последното потврдено пребарување.
  const q = params.get('q') || '';
  const [input, setInput] = useState(q);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('new');
  // При враќање на претходна адреса се обновува и текстот во полето за пребарување.
  useEffect(() => setInput(q), [q]);
  useEffect(() => {
    // При промена на пребарувањето, видот на листата или корисникот започнува ново барање. AbortController го прекинува претходното.
    const controller = new AbortController();
    setLoading(true);
    setError('');
    tripService
      .list(`?q=${encodeURIComponent(q)}&mine=${mine}`, controller.signal)
      .then(setTrips)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, mine, user]);
  // Сортирањето работи врз копија од веќе вчитената листа според буџет, просечна оцена или датум.
  const sorted = [...trips].sort((a, b) =>
    sort === 'budget'
      ? a.budget - b.budget
      : sort === 'rating'
        ? (b.rating?.average || 0) - (a.rating?.average || 0)
        : new Date(b.createdAt) - new Date(a.createdAt),
  );
  return (
    <div className="container">
      {/* На почетната страница има покана за планирање, а во личната колекција на истото место стои „Мои патувања“. */}
      {!mine ? (
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="tiny-line" /> ЗА СИТЕ ТВОИ СЛЕДНИ ПРИКАЗНИ
            </div>
            <h1>
              Следната авантура
              <br />
              почнува со <em>патека.</em>
            </h1>
            <p>
              Собери ги местата што сакаш да ги видиш.
              <br className="desktop" /> Направи свој план и сподели го со светот.
            </p>
            <div className="hero-actions">
              <Link className="button primary" to={user ? '/trips/new' : '/register'}>
                Испланирај патување <ArrowRight size={18} />
              </Link>
              <a className="text-link" href="#discover">
                Пронајди инспирација ↗
              </a>
            </div>
            <div className="hero-note">
              <span className="mini-icons">
                <MapPin size={17} />
                <Route size={17} />
                <Bookmark size={17} />
              </span>{' '}
              Твоите места. Твојот ритам.
            </div>
          </div>
          <div className="hero-art">
            <img
              src="/images/hero.svg"
              alt="Илустрација на езеро и планини со патека кон нова авантура"
            />
            <div className="floating-note">
              <span className="note-icon">
                <MapPin size={20} />
              </span>
              <div>
                <strong>Нека те однесе љубопитноста.</strong>
                <small>Планот започнува со едно место.</small>
              </div>
            </div>
            <span className="art-caption">41°07′ N &nbsp; 20°48′ E &nbsp; / &nbsp; OHRID</span>
          </div>
        </section>
      ) : (
        <PageTitle
          eyebrow="ТВОЈОТ МАЛ АТЛАС"
          title="Мои патувања"
          action={
            <Link className="button primary" to="/trips/new">
              + Ново патување
            </Link>
          }
        >
          Сите твои планови и споделени приказни на едно место.
        </PageTitle>
      )}
      <section id="discover" className="discover">
        <div className="section-top">
          <div>
            <div className="eyebrow">
              {mine ? 'СОЗДАДЕНИ ОД ТЕБЕ' : 'ИНСПИРАЦИЈА ОД ЗАЕДНИЦАТА'}
            </div>
            <h2>{mine ? 'Твојата колекција' : 'Каде ќе те однесе следната патека?'}</h2>
          </div>
          <span className="subtle">{!loading && !error && `${trips.length} патувања`}</span>
        </div>
        <div className="search-row">
          <form
            className="search-box"
            onSubmit={(e) => {
              e.preventDefault();
              // Со „Пребарај“ текстот од полето се запишува во URL. Празен внес го отстранува филтерот.
              setParams(input.trim() ? { q: input.trim() } : {});
            }}
          >
            <Search size={19} />
            <input
              aria-label="Пребарај патувања"
              placeholder="Пребарај град или патување…"
              value={input}
              maxLength={100}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit">Пребарај</button>
          </form>
          <label className="sort-control">
            <SlidersHorizontal size={16} />
            <select
              aria-label="Подреди патувања"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="new">Најнови прво</option>
              <option value="rating">Највисоко оценети</option>
              <option value="budget">Најмал буџет</option>
            </select>
          </label>
        </div>
        {q && (
          <div className="search-summary">
            Резултати за „{q}“{' '}
            <button className="text-button" onClick={() => setParams({})}>
              Исчисти
            </button>
          </div>
        )}
        <ErrorMessage>{error}</ErrorMessage>
        {/* При вчитување се прикажува индикатор, а потоа по една картичка за секој резултат. Празната листа прикажува совет. */}
        {loading ? (
          <Loading />
        ) : (
          !error &&
          (sorted.length ? (
            <div className="trip-grid">
              {sorted.map((t) => (
                <TripCard key={t._id} trip={t} />
              ))}
            </div>
          ) : (
            <Empty title={q ? 'Нема пронајдени патувања' : 'Првата патека допрва започнува'}>
              {q
                ? 'Обиди се со друг град или наслов.'
                : 'Создај патување или внеси ги почетните податоци според упатството.'}
            </Empty>
          ))
        )}
      </section>
      <section className="bottom-banner">
        <Route size={30} />
        <div>
          <h3>Добриот план остава простор за авантура.</h3>
          <p>Маршрута, активности и буџет — сè што ти треба, на едно место.</p>
        </div>
        <Link className="text-link" to={user ? '/trips/new' : '/register'}>
          Создај своја патека <ArrowRight size={17} />
        </Link>
      </section>
    </div>
  );
}
