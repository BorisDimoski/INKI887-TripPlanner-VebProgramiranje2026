import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorMessage, Field } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { newPasswordByteError } from '../utils/password.js';

export default function PasswordRecovery({ reset = false }) {
  const { hash, pathname, state } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState('');
  // Фрагментот од врската во пораката се чита во прелистувачот. Токенот се испраќа при зачувување на новата лозинка.
  const token = reset ? new URLSearchParams(hash.slice(1)).get('token') : null;
  const missingToken = reset && !token;
  const done = reset ? !hash && state?.passwordChanged === true : requested;

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError('');
    if (reset) {
      const message = newPasswordByteError(fields.get('password'));
      if (message) {
        setError(message);
        form.elements.namedItem('password').focus();
        return;
      }
    }
    if (reset && fields.get('password') !== fields.get('confirmation')) {
      setError('Внесените лозинки не се совпаѓаат.');
      form.elements.namedItem('confirmation').focus();
      return;
    }
    setBusy(true);
    try {
      if (reset) {
        await api('/auth/reset-password', {
          method: 'POST',
          anonymous: true,
          body: { token, password: fields.get('password') },
        });
        // Следната најава е со новата лозинка. Искористениот токен се отстранува од адресата.
        logout();
        navigate(pathname, { replace: true, state: { passwordChanged: true } });
      } else {
        await api('/auth/forgot-password', {
          method: 'POST',
          anonymous: true,
          body: { email: fields.get('email').trim() },
        });
        setRequested(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container narrow">
      <section className="panel auth-form">
        <h1>{reset ? 'Нова лозинка' : 'Заборавена лозинка'}</h1>
        {done ? (
          <p className="notice success" role="status">
            {reset
              ? 'Лозинката е променета. Најави се со новата лозинка.'
              : 'Ако постои сметка со оваа е-пошта, ќе добиеш врска за промена на лозинката. Провери ја и папката за несакана пошта.'}
          </p>
        ) : missingToken ? (
          <ErrorMessage>
            Недостасува токен во врската. Отвори ја целата врска од е-поштата или побарај нова.
          </ErrorMessage>
        ) : (
          <>
            <p>
              {reset
                ? 'Избери лозинка за следната најава.'
                : 'Внеси ја е-поштата со која е регистрирана сметката.'}
            </p>
            <ErrorMessage>{error}</ErrorMessage>
            <form onSubmit={submit}>
              {reset ? (
                <>
                  <Field
                    label="Нова лозинка"
                    hint="Од 8 до 72 знаци, со најмалку една латинична буква и една цифра."
                  >
                    <input
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={72}
                      pattern="(?=.*[A-Za-z])(?=.*[0-9]).+"
                    />
                  </Field>
                  <Field label="Потврди ја новата лозинка">
                    <input
                      type="password"
                      name="confirmation"
                      autoComplete="new-password"
                      required
                      maxLength={72}
                    />
                  </Field>
                </>
              ) : (
                <Field label="Е-пошта">
                  <input type="email" name="email" autoComplete="email" required maxLength={150} />
                </Field>
              )}
              <button className="button primary full" disabled={busy}>
                {busy ? 'Почекај…' : reset ? 'Зачувај нова лозинка' : 'Испрати врска'}
              </button>
            </form>
          </>
        )}
        {reset && !done && (
          <p className="auth-switch">
            <Link to="/forgot-password">Побарај нова врска</Link>
          </p>
        )}
        <p className="auth-switch">
          <Link to="/login">Назад на најава</Link>
        </p>
      </section>
    </div>
  );
}
