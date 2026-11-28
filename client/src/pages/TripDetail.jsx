import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  Wallet,
  Pencil,
  Trash2,
  Plus,
  ExternalLink,
  Printer,
  Star,
  MessageCircle,
  Route,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, tripService } from '../services/api.js';
import {
  formatDate,
  formatMoney,
  tripDays,
  fullName,
  categoryLabel,
  averageRating,
  mapsUrl,
} from '../utils/format.js';
import { ErrorMessage, Loading, Empty, Modal, Cover } from '../components/UI.jsx';
import { AuthorAvatar, TripPhotos } from '../components/Photos.jsx';
import ChildForm from '../components/ChildForm.jsx';
import BudgetChart from '../components/BudgetChart.jsx';
import { WeatherPanel } from './Weather.jsx';
export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  // tab го одредува отвореното јазиче, а modal ги содржи податоците за додавање, уредување или бришење запис.
  const [tab, setTab] = useState('plan');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  // По зачувување повторно се вчитуваат планот и поврзаните записи за да се ажурираат списоците, бројачите и буџетот.
  async function refresh() {
    setData(await tripService.detail(id));
  }
  // При промена на id или на најавениот корисник, претходните детали се отстрануваат додека се вчитуваат новите.
  useEffect(() => {
    setData(null);
    setError('');
    tripService
      .detail(id)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id, user]);
  // action испраќа барање за бришење запис или поставување оцена. Додека трае барањето, busy ги исклучува копчињата за потврда.
  async function action(path, method = 'DELETE', body) {
    setBusy(true);
    setError('');
    try {
      await api(path, { method, body });
      // По бришење на патувањето се отвора личната листа. По промена на поврзан запис се освежуваат деталите за истото патување.
      if (path === `/trips/${id}` && method === 'DELETE') navigate('/my-trips');
      else {
        await refresh();
        setModal(null);
      }
    } catch (err) {
      setError(err.message);
      setModal(null);
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <div className="container">
        <ErrorMessage>{error}</ErrorMessage>
        {!error && <Loading />}
      </div>
    );
  const { trip, activities, expenses, comments, ratings } = data;
  // Споредбата на идентификаторите покажува дали најавениот корисник е сопственик. Копчињата за уредување се достапни и за администраторот.
  const owns = user?._id === trip.owner._id;
  const edit = owns || user?.role === 'admin';
  // Оцената на најавениот корисник одредува колку ѕвезди се означени како избрани.
  const mineRating = ratings.find((r) => r.author?._id === user?._id);
  // Записите ги делат истите копчиња, но дозволите за уредување и бришење може да се различни кај коментарите.
  const editButtons = (type, item, allowEdit = edit, allowDelete = edit) => (
    <div className="row-actions">
      {allowEdit && (
        <button
          className="icon-button"
          aria-label="Уреди запис"
          onClick={() => setModal({ type, item })}
        >
          <Pencil size={15} />
        </button>
      )}
      {allowDelete && (
        <button
          className="icon-button danger-text"
          aria-label="Избриши запис"
          onClick={() =>
            setModal({
              deletePath: `/trips/${id}/${type}/${item._id}`,
              title: 'Избриши го записот?',
            })
          }
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
  return (
    <div className="container detail">
      <Link className="back-link" to="/">
        <ArrowLeft size={16} /> Сите патувања
      </Link>
      <div className="detail-cover">
        <Cover type={trip.cover} />
        <span className="image-tag">
          <MapPin size={14} /> {trip.destination}
        </span>
      </div>
      <div className="detail-heading">
        <div>
          <div className="eyebrow">
            {trip.visibility === 'public' ? 'ЈАВНО ПАТУВАЊЕ' : 'ПРИВАТНО ПАТУВАЊЕ'} ·{' '}
            {tripDays(trip.startDate, trip.endDate)} ДЕНА
          </div>
          <h1>{trip.title}</h1>
          <div className="detail-author">
            <AuthorAvatar author={trip.owner} />
            {user?.role === 'admin' ? <Link to={`/admin/profiles/${trip.owner._id}`}>{fullName(trip.owner)}</Link> : fullName(trip.owner)}
            <span className="rating">
              <Star size={14} fill="currentColor" /> {averageRating(ratings)} ({ratings.length}{' '}
              оценки)
            </span>
          </div>
        </div>
        {/* „Извештај“ го отвора печатењето во прелистувачот. Правилата за печатење во styles.css ги прикажуваат сите јазичиња. */}
        <div className="detail-actions">
          <button className="button secondary" onClick={() => window.print()}>
            <Printer size={16} /> Извештај
          </button>
          {edit && (
            <>
              <Link className="button secondary" to={`/trips/${id}/edit`}>
                <Pencil size={16} /> Уреди
              </Link>
              <button
                className="icon-button danger-text"
                aria-label="Избриши патување"
                onClick={() =>
                  setModal({
                    deletePath: `/trips/${id}`,
                    title: 'Избриши го патувањето?',
                    description:
                      'Ќе се избришат и сите активности, трошоци, коментари и оценки поврзани со него.',
                  })
                }
              >
                <Trash2 size={19} />
              </button>
            </>
          )}
        </div>
      </div>
      <p className="trip-description">{trip.description}</p>
      <div className="detail-facts">
        <span>
          <CalendarDays size={18} />
          {formatDate(trip.startDate)} — {formatDate(trip.endDate)}
        </span>
        <span>
          <Wallet size={18} />
          Буџет: {formatMoney(trip.budget)}
        </span>
        <span>
          <Route size={18} />
          {trip.stops.length} станици
        </span>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {/* Клик на јазиче ја менува локалната состојба tab. Веќе вчитаните детали остануваат достапни. */}
      <div className="tabs" role="tablist" aria-label="Детали за патувањето">
        {[
          ['plan', 'Маршрута и план'],
          ['budget', 'Буџет и трошоци'],
          ['community', `Коментари (${comments.length})`],
          ['weather', 'Временска прогноза'],
        ].map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? 'active' : ''}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={tab === 'plan' ? 'tab-content active' : 'tab-content'}>
        <TripPhotos key={id + (user?._id || '')} id={id} edit={edit} />
        <div className="detail-columns">
          <section className="panel route-panel">
            <div className="section-heading">
              <h2>Место по место</h2>
              <MapPin size={20} />
            </div>
            {/* Секоја станица има своја врска до картата, а копчето под листата ја отвора целата маршрута по истиот редослед. */}
            <ol className="route-list">
              {trip.stops.map((s, i) => (
                <li key={s._id || i}>
                  <span>{i + 1}</span>
                  <div>
                    <strong>{s.place}</strong>
                    <small>{s.city}</small>
                  </div>
                  <a
                    href={mapsUrl([s])}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Отвори ${s.place} во Google Maps`}
                  >
                    <ExternalLink size={16} />
                  </a>
                </li>
              ))}
            </ol>
            <a
              className="button secondary full"
              href={mapsUrl(trip.stops)}
              target="_blank"
              rel="noreferrer"
            >
              Отвори рута во Google Maps <ExternalLink size={15} />
            </a>
            <p className="hint">
              Google Maps може да прикаже помал број меѓустаници на мобилен уред. Секоја станица има
              и посебен линк.
            </p>
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>План на активности</h2>
              {edit && (
                <button
                  className="button secondary small-button"
                  onClick={() => setModal({ type: 'activities' })}
                >
                  <Plus size={16} /> Активност
                </button>
              )}
            </div>
            {/* Секоја активност се прикажува со датум и час. Копчето за додавање ја отвора формата ChildForm. */}
            {activities.length ? (
              <div className="activity-list">
                {activities.map((a) => (
                  <article className="activity-row" key={a._id}>
                    <div className="activity-time">
                      {a.time}
                      <small>{formatDate(a.date)}</small>
                    </div>
                    <div className="row-main">
                      <span className="category">{categoryLabel(a.category)}</span>
                      <h3>{a.title}</h3>
                      {a.notes && <p>{a.notes}</p>}
                    </div>
                    {editButtons('activities', a)}
                  </article>
                ))}
              </div>
            ) : (
              <Empty title="Остави место за убави моменти">
                Додај ја првата активност во планот.
              </Empty>
            )}
          </section>
        </div>
      </div>
      <div className={tab === 'budget' ? 'tab-content active' : 'tab-content'}>
        <section className="panel">
          <div className="section-heading">
            <h2>Буџетот на твоето патување</h2>
            {edit && (
              <button
                className="button secondary small-button"
                onClick={() => setModal({ type: 'expenses' })}
              >
                <Plus size={16} /> Трошок
              </button>
            )}
          </div>
          {/* Од истата листа на трошоци графиконот ги пресметува збировите, а под него се гледа секој поединечен износ. */}
          <BudgetChart expenses={expenses} budget={trip.budget} />
          {expenses.length ? (
            <div className="expense-list">
              {expenses.map((e) => (
                <div className="expense-row" key={e._id}>
                  <div className="row-main">
                    <strong>{e.title}</strong>
                    <small>{categoryLabel(e.category)}</small>
                  </div>
                  <strong>{formatMoney(e.amount)}</strong>
                  {editButtons('expenses', e)}
                </div>
              ))}
            </div>
          ) : (
            <Empty title="Сè уште нема трошоци">
              Додај сместување, превоз, храна или друг трошок.
            </Empty>
          )}
        </section>
      </div>
      <div className={tab === 'community' ? 'tab-content active' : 'tab-content'}>
        <div className="detail-columns">
          <section className="panel">
            <h2>Оцени ја оваа патека</h2>
            <div className="big-rating">
              {averageRating(ratings)} <Star size={30} fill="currentColor" />
            </div>
            <p className="subtle">{ratings.length} оценки од заедницата</p>
            {/* Најавен патник може да го оцени туѓиот план. Со нов клик на ѕвезда ја менува својата претходна оцена. */}
            {user && !owns ? (
              <div className="rating-controls" aria-label="Избери оценка">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    disabled={busy}
                    key={value}
                    className={mineRating?.value >= value ? 'star-button chosen' : 'star-button'}
                    aria-label={`Оцени со ${value}`}
                    onClick={() => action(`/trips/${id}/ratings`, 'PUT', { value })}
                  >
                    <Star fill="currentColor" size={27} />
                  </button>
                ))}
              </div>
            ) : (
              <p className="hint">
                {owns
                  ? 'Другите патници можат да го оценат твоето патување.'
                  : 'Најави се за да оставиш оценка.'}
              </p>
            )}
            {mineRating && (
              <button
                className="text-button"
                disabled={busy}
                onClick={() =>
                  setModal({
                    deletePath: `/trips/${id}/ratings/${mineRating._id}`,
                    title: 'Отстрани ја оценката?',
                  })
                }
              >
                Отстрани ја мојата оценка
              </button>
            )}
            {user?.role === 'admin' &&
              ratings.map((r) => (
                <div className="expense-row" key={r._id}>
                  <span>
                    {fullName(r.author)} · {r.value}/5
                  </span>
                  {editButtons('ratings', r, false, true)}
                </div>
              ))}
          </section>
          <section className="panel">
            <div className="section-heading">
              <h2>
                <MessageCircle size={20} /> Разговор за патувањето
              </h2>
              {user && (
                <button
                  className="button secondary small-button"
                  onClick={() => setModal({ type: 'comments' })}
                >
                  <Plus size={16} /> Коментар
                </button>
              )}
            </div>
            {comments.length ? (
              comments.map((c) => (
                <article className="comment" key={c._id}>
                  <div className="comment-top">
                    <AuthorAvatar author={c.author} />
                    <strong>{fullName(c.author)}</strong>
                    <small>{formatDate(c.createdAt)}</small>
                    {/* Авторот и администраторот можат да го уредат коментарот. Сопственикот на патувањето може и да отстрани туѓ коментар. */}
                    {editButtons(
                      'comments',
                      c,
                      user?._id === c.author?._id || user?.role === 'admin',
                      edit || user?._id === c.author?._id,
                    )}
                  </div>
                  <p>{c.text}</p>
                </article>
              ))
            ) : (
              <Empty title="Започни го разговорот">
                Сподели совет или прашај нешто за ова патување.
              </Empty>
            )}
            {!user && (
              <Link className="text-link" to="/login">
                Најави се за да коментираш →
              </Link>
            )}
          </section>
        </div>
      </div>
      <div className={tab === 'weather' ? 'tab-content active' : 'tab-content'}>
        <section className="panel">
          <h2>Времето во {trip.destination}</h2>
          {/* Главната дестинација на патувањето е почетната вредност во полето за град. */}
          <WeatherPanel initialCity={trip.destination} />
        </section>
      </div>
      {/* deletePath отвора потврда за бришење. За додавање или уредување, ChildForm ги добива типот и податоците за записот. */}
      {modal && (
        <Modal
          title={
            modal.title ||
            `${modal.item ? 'Уреди' : 'Додај'} ${{ activities: 'активност', expenses: 'трошок', comments: 'коментар' }[modal.type]}`
          }
          onClose={() => !busy && setModal(null)}
        >
          {modal.deletePath ? (
            <>
              <p>{modal.description || 'Оваа промена не може да се врати.'}</p>
              <div className="form-actions">
                <button className="button secondary" disabled={busy} onClick={() => setModal(null)}>
                  Откажи
                </button>
                <button
                  className="button danger"
                  disabled={busy}
                  onClick={() => action(modal.deletePath)}
                >
                  {busy ? 'Се брише…' : 'Да, избриши'}
                </button>
              </div>
            </>
          ) : (
            <ChildForm
              type={modal.type}
              item={modal.item}
              trip={trip}
              onCancel={() => setModal(null)}
              onSaved={async () => {
                await refresh();
                setModal(null);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
