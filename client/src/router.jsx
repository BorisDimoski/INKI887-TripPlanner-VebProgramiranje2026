import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { Loading, Empty } from './components/UI.jsx';
import Explore from './pages/Explore.jsx';
import Auth from './pages/Auth.jsx';
import TripForm from './pages/TripForm.jsx';
import TripDetail from './pages/TripDetail.jsx';
import Weather from './pages/Weather.jsx';
import Admin from './pages/Admin.jsx';
import Database from './pages/Database.jsx';
import Profile from './pages/Profile.jsx';
function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}
export default function AppRouter() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Explore key="explore" />} />
        <Route
          path="my-trips"
          element={
            <Protected>
              <Explore key="mine" mine />
            </Protected>
          }
        />
        <Route path="login" element={<Auth key="login" />} />
        <Route path="register" element={<Auth key="register" register />} />
        <Route
          path="trips/new"
          element={
            <Protected>
              <TripForm key="new" />
            </Protected>
          }
        />
        <Route path="trips/:id" element={<TripDetail />} />
        <Route
          path="trips/:id/edit"
          element={
            <Protected>
              <TripForm key="edit" />
            </Protected>
          }
        />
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
