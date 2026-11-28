import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Loading, Empty } from './components/UI.jsx';
import Explore from './pages/Explore.jsx';
import Auth from './pages/Auth.jsx';
import PasswordRecovery from './pages/PasswordRecovery.jsx';
import TripForm from './pages/TripForm.jsx';
import TripDetail from './pages/TripDetail.jsx';
import Weather from './pages/Weather.jsx';
import Admin from './pages/Admin.jsx';
import Database from './pages/Database.jsx';
import Profile from './pages/Profile.jsx';
// Protected ја чека проверката на сесијата пред да ја прикаже страницата или да го пренасочи корисникот.
function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  // Само администраторот го гледа овој екран. Серверот посебно ги проверува дозволите при секое заштитено барање.
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
export default function AppRouter() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // При промена на патеката прелистувачот го поместува приказот на врвот на страницата.
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* „Откриј“ и „Мои патувања“ ја користат истата компонента. Со mine таа ги бара само патувањата на најавениот корисник. */}
        <Route index element={<Explore key="explore" />} />
        <Route
          path="my-trips"
          element={
            <Protected>
              <Explore key="mine" mine />
            </Protected>
          }
        />
        {/* register ги вклучува полињата за регистрација. Различниот key ја ресетира формата при премин меѓу најава и регистрација. */}
        <Route path="login" element={<Auth key="login" />} />
        <Route path="register" element={<Auth key="register" register />} />
        <Route path="forgot-password" element={<PasswordRecovery key="forgot" />} />
        {/* Секоја врска за промена отвора свежа форма, дури и во веќе отвореното јазиче. */}
        <Route path="reset-password" element={<PasswordRecovery key={`reset${hash}`} reset />} />
        <Route
          path="trips/new"
          element={
            <Protected>
              <TripForm key="new" />
            </Protected>
          }
        />
        {/* Параметарот :id кажува кое патување да се вчита за преглед или за уредување. */}
        <Route path="trips/:id" element={<TripDetail />} />
        <Route
          path="trips/:id/edit"
          element={
            <Protected>
              <TripForm key="edit" />
            </Protected>
          }
        />
        <Route path="admin/profiles/:userId" element={<Protected admin><Profile /></Protected>} />
        <Route path="weather" element={<Weather />} />
        <Route
          path="profile"
          element={
            <Protected>
              <Profile />
            </Protected>
          }
        />
        <Route
          path="admin"
          element={
            <Protected admin>
              <Admin />
            </Protected>
          }
        />
        {/* За демо-алатката серверот бара посебен клуч. Последната рута подолу ги опфаќа непознатите адреси. */}
        <Route path="db" element={<Database />} />
        <Route
          path="*"
          element={
            <div className="container">
              <Empty title="Оваа патека не постои">
                <Link to="/">Врати се на почетната страница</Link>
              </Empty>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
