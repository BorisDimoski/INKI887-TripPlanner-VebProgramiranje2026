import { useState } from 'react';
import { Activity, Expense, Comment } from '../models/index.js';
import { api } from '../services/api.js';
import { categoryLabel } from '../utils/format.js';
import { Field, ErrorMessage } from './UI.jsx';
export default function ChildForm({ type, item, trip, onSaved, onCancel }) {
  // При уредување формата ги презема вредностите од избраниот запис. За нов запис почетните вредности зависат од типот.
  const initial =
    item ||
    (type === 'activities'
      ? new Activity({ date: trip.startDate.slice(0, 10) })
      : type === 'expenses'
        ? new Expense()
        : new Comment());
  // Датумот од серверот може да содржи и час. На полето date му треба само делот година-месец-ден.
  const [form, setForm] = useState({
    ...initial,
    ...(initial.date ? { date: initial.date.slice(0, 10) } : {}),
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Промената на едно поле создава копија од form со останатите внесени вредности.
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // POST додава запис во патувањето. При уредување PUT го вклучува и идентификаторот на записот во адресата.
      await api(`/trips/${trip._id}/${type}${item ? `/${item._id}` : ''}`, {
        method: item ? 'PUT' : 'POST',
        body: { ...form, ...(type === 'expenses' ? { amount: Number(form.amount) } : {}) },
      });
      // Родителската страница повторно ги вчитува деталите за промената да се види веднаш.
      await onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <ErrorMessage>{error}</ErrorMessage>
      {/* За коментар е доволен текст. Активноста има датум во рамките на патувањето, а трошокот има износ во евра. */}
      {type === 'comments' ? (
        <Field label="Коментар">
          <textarea
            required
            minLength={2}
            maxLength={500}
            rows={4}
            value={form.text}
            onChange={(e) => set('text', e.target.value)}
          />
        </Field>
      ) : (
        <>
          <Field label="Наслов">
            <input
              required
              minLength={2}
              maxLength={120}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
            />
          </Field>
          {type === 'activities' ? (
            <>
              <div className="form-row">
                <Field label="Датум">
                  <input
                    type="date"
                    required
                    min={trip.startDate.slice(0, 10)}
                    max={trip.endDate.slice(0, 10)}
                    value={form.date}
                    onChange={(e) => set('date', e.target.value)}
                  />
                </Field>
                <Field label="Време">
                  <input
                    type="time"
                    required
                    value={form.time}
                    onChange={(e) => set('time', e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Белешки">
                <textarea
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                />
              </Field>
            </>
          ) : (
            <Field label="Износ (€)">
              <input
                type="number"
                required
                min="0.01"
                max="1000000"
                step="0.01"
                value={form.amount}
                onChange={(e) => set('amount', e.target.value)}
              />
            </Field>
          )}
          <Field label="Категорија">
            <select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {(type === 'activities'
                ? ['visit', 'food', 'transport', 'stay']
                : ['food', 'transport', 'stay', 'other']
              ).map((c) => (
                <option key={c} value={c}>
                  {categoryLabel(c)}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" onClick={onCancel}>
          Откажи
        </button>
        <button className="button primary" disabled={busy}>
          {busy ? 'Се зачувува…' : 'Зачувај'}
        </button>
      </div>
    </form>
  );
}
