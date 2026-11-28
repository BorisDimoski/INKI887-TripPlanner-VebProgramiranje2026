import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { fullName } from '../utils/format.js';
import { api } from '../services/api.js';
import { PageTitle, ErrorMessage, Loading, Modal } from '../components/UI.jsx';
import { PhotoInput } from '../components/Photos.jsx';

export default function Profile() {
  const { userId } = useParams();
  const { user } = useAuth();
  // При премин на друг профил, новиот key ја отвора компонентата со празна состојба.
  return <ProfileDetails key={userId || user._id} userId={userId} user={user} />;
}
function ProfileDetails({ userId, user }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const path = '/admin/profiles/' + userId;
  // Сопствениот профил ја користи сесијата, а туѓ профил се чита преку администраторската рута.
  useEffect(() => {
    const controller = new AbortController();
    api(userId ? path : '/profile/avatar', { signal: controller.signal })
      .then((data) => setProfile(userId ? data : { ...user, ...data }))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [path, userId, user]);
  async function upload(file) {
    const { avatar } = await api('/profile/avatar', { method: 'PUT', body: file });
    // Одговорот ја содржи обработената слика. Останатите полиња на профилот се задржуваат.
    setProfile((old) => ({ ...old, avatar }));
  }
  async function promote() {
    // По потврдата во дијалогот се бара промена на улогата. Новата улога се прикажува по одговор од серверот.
    setConfirming(false);
    setBusy(true);
    try {
      const { role } = await api(path + '/promote', { method: 'PUT' });
      setProfile((old) => ({ ...old, role }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (!profile) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  return (
    <div className="container narrow">
      <PageTitle eyebrow={userId ? 'КОРИСНИЧКИ ПРОФИЛ' : 'МОЈ ПРОФИЛ'} title={fullName(profile)} />
      <section className="panel profile-panel">
        {profile.avatar ? (
          <img
            className="avatar large profile-photo"
            src={profile.avatar}
            alt="Профилна фотографија"
          />
        ) : (
          <span className="avatar large">{profile.name[0]}</span>
        )}
        {profile._id === user._id && (
          <PhotoInput label="Избери профилна фотографија" onUpload={upload} />
        )}
        <dl>
          <dt>Име</dt>
          <dd>{profile.name}</dd>
          <dt>Презиме</dt>
          <dd>{profile.surname}</dd>
          <dt>Е-пошта</dt>
          <dd>{profile.email}</dd>
          <dt>Улога</dt>
          <dd>{profile.role === 'admin' ? 'Администратор' : 'Патник'}</dd>
        </dl>
        <ErrorMessage>{error}</ErrorMessage>
        {userId && profile.role !== 'admin' && (
          <button className="button primary" disabled={busy} onClick={() => setConfirming(true)}>
            Назначи за администратор
          </button>
        )}
        {userId ? (
          <Link to="/admin">Назад до корисниците</Link>
        ) : (
          <Link className="button primary" to="/my-trips">
            Прегледај ги моите патувања →
          </Link>
        )}
        {confirming && <Modal title="Доделување администраторска улога" onClose={() => setConfirming(false)}>
          <p>Да се додели администраторски пристап на {fullName(profile)}?</p>
          <div className="form-actions">
            <button className="button secondary" onClick={() => setConfirming(false)}>Откажи</button>
            <button className="button primary" onClick={promote}>Потврди назначување</button>
          </div>
        </Modal>}
      </section>
    </div>
  );
}
