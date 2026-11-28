import { useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PageTitle, Field, ErrorMessage, Modal } from '../components/UI.jsx';
export default function Database() {
  // Внесениот клуч останува во состојбата на формата и се додава во заглавието на барањето.
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const { logout } = useAuth();
  async function run(method) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      // За оваа алатка серверот го проверува X-DB-Key. POST внесува почетни податоци, а DELETE ја празни базата.
      const result = await api('/db', { method, anonymous: true, headers: { 'X-DB-Key': key } });
      setMessage(result.message);
      // По успешно празнење на базата завршува и тековната сесија, бидејќи се избришани и сметките.
      if (method === 'DELETE') logout();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setModal(false);
    }
  }
  return (
    <div className="container narrow">
      <PageTitle eyebrow="АЛАТКА ЗА ДЕМОНСТРАЦИЈА" title="База на податоци">
        Внеси ги почетните податоци или испразни ја базата за нова демонстрација.
      </PageTitle>
      <section className="panel">
        <p>
          Потребен е <code>DB_TOOLS_KEY</code> од серверскиот <code>.env</code>. Клучот не се
          зачувува во прелистувачот. Алатката работи само кога е вклучено{' '}
          <code>ENABLE_DB_TOOLS</code>.
        </p>
        <Field label="Клуч за базата">
          <input
            type="password"
            required
            minLength={32}
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        </Field>
        <ErrorMessage>{error}</ErrorMessage>
        {message && (
          <div className="notice success" role="status">
            {message}
          </div>
        )}
        <div className="form-actions">
          <button
            className="button secondary"
            disabled={busy || key.length < 32}
            onClick={() => run('POST')}
          >
            Внеси почетни податоци
          </button>
          <button
            className="button danger"
            disabled={busy || key.length < 32}
            onClick={() => setModal(true)}
          >
            Избриши ги сите податоци
          </button>
        </div>
        <p className="hint">
          Бришењето ги вклучува и сите сметки. Потоа внеси почетни податоци со истиот клуч и најави
          се со ADMIN_EMAIL / ADMIN_PASSWORD од .env.
        </p>
      </section>
      {/* Првиот клик само го отвора предупредувањето. Барањето за бришење оди по потврда во овој дијалог. */}
      {modal && (
        <Modal title="Испразни ја целата база?" onClose={() => !busy && setModal(false)}>
          <p>
            Ова трајно ги брише сите корисници, патувања, активности, трошоци, коментари и оценки.
          </p>
          <div className="form-actions">
            <button className="button secondary" disabled={busy} onClick={() => setModal(false)}>
              Откажи
            </button>
            <button className="button danger" disabled={busy} onClick={() => run('DELETE')}>
              {busy ? 'Се брише…' : 'Да, избриши сè'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
