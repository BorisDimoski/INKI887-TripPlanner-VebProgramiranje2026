import { createContext, useContext, useEffect, useState } from 'react';
import { api, userService } from '../services/api.js';
const AuthContext = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (sessionStorage.getItem('pateka-token'))
      userService
        .me()
        .then(setUser)
        .catch(() => sessionStorage.removeItem('pateka-token'))
        .finally(() => setLoading(false));
    else setLoading(false);
    const clear = () => setUser(null);
    window.addEventListener('pateka-logout', clear);
    return () => window.removeEventListener('pateka-logout', clear);
  }, []);
  async function login(mode, body) {
    const result = await api(`/auth/${mode}`, { method: 'POST', body, anonymous: true });
    sessionStorage.setItem('pateka-token', result.token);
    setUser(result.user);
  }
  function logout() {
    sessionStorage.removeItem('pateka-token');
    setUser(null);
  }
  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
