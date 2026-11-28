import { useEffect, useRef, useId, cloneElement } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, CalendarDays, Star, X, Compass } from 'lucide-react';
import { formatDate, tripDays, shorten, fullName } from '../utils/format.js';
// Пораката се појавува само кога има текст за грешка. Со role="alert" ја најавува и читачот на екран.
export function ErrorMessage({ children }) {
  return children ? (
    <div className="notice error" role="alert">
      {children}
    </div>
  ) : null;
}
// Индикаторот се прикажува додека страницата чека одговор од серверот.
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spinner" /> Се вчитува…
    </div>
  );
}
// Кога пребарувањето е успешно, но листата е празна, страницата предава наслов и совет за следниот чекор.
export function Empty({ title = 'Сè уште нема записи', children }) {
  return (
    <div className="empty">
      <Compass size={36} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
// useId создава посебна ознака за секое поле. Со cloneElement полето ги добива врските до називот и помошниот текст.
export function Field({ label, children, hint }) {
  const id = useId();
  return (
    <label className="field">
      <span id={id}>{label}</span>
      {cloneElement(children, {
        'aria-labelledby': id,
        'aria-describedby': hint ? `${id}-hint` : undefined,
      })}
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </label>
  );
}
// ref упатува на HTML-дијалогот. Ефектот го отвора при прикажување и го затвора кога компонентата се отстранува.
export function Modal({ title, children, onClose }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      onClick={(e) => {
        // Кликот на позадината го затвора дијалогот, а кликот врз полето за внес останува во формата.
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon-button" aria-label="Затвори" onClick={onClose}>
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
// Вредноста на cover е и име на локалната SVG-илустрација за избраното патување.
export function Cover({ type = 'lake', className = '' }) {
  return (
    <div className={`cover cover-${type} ${className}`}>
      <img src={`/images/${type}.svg`} alt="" />
    </div>
  );
}
// Картичката води до деталите за патувањето и ги прикажува дестинацијата, авторот, траењето и оцената.
export function TripCard({ trip }) {
  return (
    <Link to={`/trips/${trip._id}`} className="trip-card">
      <div className="card-image">
        <Cover type={trip.cover} />
        <span className="image-tag">
          <MapPin size={13} /> {trip.destination}
        </span>
        <span className="round-arrow">
          <ArrowUpRight size={19} />
        </span>
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span>{trip.visibility === 'private' ? 'ПРИВАТНО ПАТУВАЊЕ' : 'СПОДЕЛЕНА ПАТЕКА'}</span>
          <span className="rating">
            <Star size={13} fill="currentColor" />{' '}
            {trip.rating?.count ? Number(trip.rating.average).toFixed(1) : 'Ново'}
          </span>
        </div>
        <h3>{trip.title}</h3>
        <p>{shorten(trip.description || 'Нова дестинација, нови спомени.', 90)}</p>
        <div className="card-bottom">
          <span>
            <CalendarDays size={14} /> {formatDate(trip.startDate)}
          </span>
          <span>{tripDays(trip.startDate, trip.endDate)} дена</span>
        </div>
        <div className="card-author">
          <span className="avatar small">{trip.owner?.name?.[0] || 'П'}</span>
          {fullName(trip.owner) || 'Патник'}
          <span className="stop-count">{trip.stops.length} станици</span>
        </div>
      </div>
    </Link>
  );
}
// Страниците го делат истиот распоред за наслов. Преку children додаваат опис, а преку action можат да додадат копче.
export function PageTitle({ eyebrow, title, children, action }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}
