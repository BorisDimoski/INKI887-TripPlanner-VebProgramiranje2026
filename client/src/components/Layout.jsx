import { Link, NavLink, Outlet } from 'react-router-dom';
import { Compass, Plus, LogOut, Menu, X, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
export default function Layout() {
  const { user, logout } = useAuth();
  // open покажува дали мобилното мени е отворено. Изборот на врска го затвора.
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="header">
        <div className="nav-wrap">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <Compass size={25} />
            </span>
            патека<span className="brand-dot">.</span>
          </Link>
          <button
            className="mobile-menu icon-button"
            aria-label="Отвори мени"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          {/* Активната врска ја означува NavLink. „Мои патувања“ се појавува по најава, а „Администрација“ само за администраторот. */}
          <nav className={open ? 'nav open' : 'nav'} onClick={() => setOpen(false)}>
            <NavLink to="/" end>
              Откриј
            </NavLink>
            {user && <NavLink to="/my-trips">Мои патувања</NavLink>}
            <NavLink to="/weather">Временска прогноза</NavLink>
            {user?.role === 'admin' && <NavLink to="/admin">Администрација</NavLink>}
          </nav>
          {/* Најавениот корисник тука добива профил и одјава. За гостинот копчето за нов план води до регистрација. */}
          <div className="nav-actions">
            {user ? (
              <>
                <Link to="/profile" className="profile-link">
                  <span className="avatar">{user.name[0]}</span>
                  <span>{user.name}</span>
                </Link>
                <button
                  className="icon-button"
                  title="Одјави се"
                  aria-label="Одјави се"
                  onClick={logout}
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link className="login-link" to="/login">
                Најава
              </Link>
            )}
            <Link className="button primary small-button" to={user ? '/trips/new' : '/register'}>
              <Plus size={16} /> {user ? 'Ново патување' : 'Започни тука'}
            </Link>
          </div>
        </div>
      </header>
      <main>
        {/* Рутерот тука ја вметнува избраната страница. Заглавието и подножјето се заеднички за сите екрани. */}
        <Outlet />
      </main>
      <footer className="footer">
        <div>
          <Link className="brand" to="/">
            <Compass size={22} /> патека.
          </Link>
          <p>Малку планирање. Многу спомени.</p>
        </div>
        <div className="footer-links">
          <Link to="/">
            Откриј патувања <ArrowUpRight size={14} />
          </Link>
          <a href="/api/docs/">API документација</a>
          <span>Trip Planner · 2026</span>
        </div>
      </footer>
    </>
  );
}
