import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2, Database } from 'lucide-react';
import { api } from '../services/api.js';
import { fullName } from '../utils/format.js';
import { PageTitle, ErrorMessage, Loading, Modal, Field } from '../components/UI.jsx';
import { useAuth } from '../context/AuthContext.jsx';
export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  // Листата на сметки се вчитува при отворање на страницата и по секоја успешна промена.
  const refresh = () => api('/admin/users').then(setUsers);
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
  }, []);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      // modal.user ја содржи избраната сметка. PUT ги испраќа изменетите полиња, а DELETE го потврдува бришењето на серверот.
      await api(`/admin/users/${modal.user._id}`, {
        method: modal.remove ? 'DELETE' : 'PUT',
        body: modal.remove ? undefined : Object.fromEntries(new FormData(e.currentTarget)),
      });
      await refresh();
      setModal(null);
    } catch (err) {
      setError(err.message);
      setModal(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="container">
      <PageTitle
        eyebrow="АДМИНИСТРАТОРСКИ ПРИСТАП"
        title="Управување со заедницата"
        action={
          <Link className="button secondary" to="/db">
            <Database size={17} /> База на податоци
          </Link>
        }
      >
        Уреди ги корисничките профили и нивните улоги. Сите патувања се достапни во „Откриј“.
      </PageTitle>
      <ErrorMessage>{error}</ErrorMessage>
      {!users ? (
        !error && <Loading />
      ) : (
        <section className="panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Корисник</th>
                  <th>Е-пошта</th>
                  <th>Улога</th>
                  <th>Дејства</th>
                </tr>
              </thead>
              <tbody>
                {/* Секој ред прикажува една сметка. Тековната има ознака „ти“ и копчето за нејзино бришење е исклучено. */}
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <Link to={`/admin/profiles/${u._id}`}>{fullName(u)}</Link> {u._id === user._id && <small>(ти)</small>}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className="badge">
                        {u.role === 'admin' ? 'Администратор' : 'Корисник'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={`Уреди ${fullName(u)}`}
                        onClick={() => setModal({ user: u })}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        className="icon-button danger-text"
                        disabled={u._id === user._id}
                        aria-label={`Избриши ${fullName(u)}`}
                        onClick={() => setModal({ user: u, remove: true })}
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {/* Дијалогот ги прикажува постојните податоци за уредување или последна потврда за бришење. */}
      {modal && (
        <Modal
          title={modal.remove ? 'Избриши корисник?' : 'Уреди корисник'}
          onClose={() => !busy && setModal(null)}
        >
          <form onSubmit={save}>
            {modal.remove ? (
              <p>Ќе се избришат {fullName(modal.user)}, неговите патувања, коментари и оценки.</p>
            ) : (
              <>
                <Field label="Име">
                  <input
                    name="name"
                    defaultValue={modal.user.name}
                    required
                    minLength={2}
                    maxLength={60}
                  />
                </Field>
                <Field label="Презиме">
                  <input
                    name="surname"
                    defaultValue={modal.user.surname}
                    required
                    minLength={2}
                    maxLength={60}
                  />
                </Field>
                <Field label="Улога">
                  <select name="role" defaultValue={modal.user.role}>
                    <option value="user">Корисник</option>
                    <option value="admin">Администратор</option>
                  </select>
                </Field>
              </>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setModal(null)}
              >
                Откажи
              </button>
              <button className={`button ${modal.remove ? 'danger' : 'primary'}`} disabled={busy}>
                {busy ? 'Почекај…' : modal.remove ? 'Да, избриши' : 'Зачувај'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
