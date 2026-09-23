import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorMessage, Field } from '../components/UI.jsx';
export default function Auth({ register = false }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/my-trips" replace />;
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await login(register ? 'register' : 'login', data);
      navigate('/my-trips');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container auth-layout">
      <div className="auth-story">
        <Compass size={40} />
        <div className="eyebrow">ТВОЈАТА ПРИКАЗНА ПОЧНУВА ТУКА</div>
        <h1>
          Повеќе места.
          <br />
          Повеќе спомени.
        </h1>
        <p>Претвори го „еден ден“ во следното патување.</p>
        <img src="/images/mountain.svg" alt="Планински пејзаж" />
      </div>
      <section className="auth-form">
        <div className="eyebrow">ДОБРЕДОЈДЕ ВО ПАТЕКА</div>
        <h1>{register ? 'Создај сметка' : 'Убаво е што си тука.'}</h1>
        <p>
          {register
            ? 'Мал чекор до твојата следна авантура.'
            : 'Најави се и продолжи со планирањето.'}
        </p>
        <ErrorMessage>{error}</ErrorMessage>
        <form onSubmit={submit}>
          {register && (
            <div className="form-row">
              <Field label="Име">
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="given-name"
                />
              </Field>
              <Field label="Презиме">
                <input
                  name="surname"
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="family-name"
                />
              </Field>
            </div>
          )}
          <Field label="Е-пошта">
            <input
              name="email"
              type="email"
              required
              maxLength={150}
              autoComplete="email"
              placeholder="ime@example.com"
            />
          </Field>
          <Field
            label="Лозинка"
            hint={register ? 'Најмалку 8 знаци, со латинична буква и број.' : undefined}
          >
            <input
              name="password"
              type="password"
              required
              minLength={register ? 8 : 1}
              maxLength={72}
              pattern={register ? '(?=.*[A-Za-z])(?=.*[0-9]).+' : undefined}
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </Field>
          <button className="button primary full" disabled={busy}>
            {busy ? 'Почекај…' : register ? 'Регистрирај се' : 'Најави се'} <ArrowRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Веќе имаш сметка?' : 'Сè уште немаш сметка?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Најави се' : 'Регистрирај се'}
          </Link>
        </p>
      </section>
    </div>
  );
}
