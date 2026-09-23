import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { fullName } from '../utils/format.js';
import { PageTitle } from '../components/UI.jsx';
export default function Profile() {
  const { user } = useAuth();
  return (
    <div className="container narrow">
      <PageTitle eyebrow="МОЈ ПРОФИЛ" title={fullName(user)}>
        Твојата лична почетна точка.
      </PageTitle>
      <section className="panel profile-panel">
        <span className="avatar large">{user.name[0]}</span>
        <dl>
          <dt>Име</dt>
          <dd>{user.name}</dd>
          <dt>Презиме</dt>
          <dd>{user.surname}</dd>
          <dt>Е-пошта</dt>
          <dd>{user.email}</dd>
          <dt>Улога</dt>
          <dd>{user.role === 'admin' ? 'Администратор' : 'Патник'}</dd>
        </dl>
        <Link className="button primary" to="/my-trips">
          Прегледај ги моите патувања →
        </Link>
      </section>
    </div>
  );
}
