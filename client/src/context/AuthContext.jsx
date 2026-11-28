import { createContext, useContext, useEffect, useState } from 'react';
import { api, userService } from '../services/api.js';
// Од овој контекст и менито и страниците го читаат истиот најавен корисник.
const AuthContext = createContext();
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // По освежување на страницата, зачуваниот токен се испраќа до /auth/me за повторно вчитување на профилот.
    if (sessionStorage.getItem('pateka-token'))
      userService
        .me()
        .then(setUser)
        .catch(() => sessionStorage.removeItem('pateka-token'))
        .finally(() => setLoading(false));
    else setLoading(false);
    // Настанот pateka-logout го отстранува корисникот од состојбата. При отстранување на компонентата се откачува и слушателот.
    const clear = () => setUser(null);
    window.addEventListener('pateka-logout', clear);
    return () => window.removeEventListener('pateka-logout', clear);
  }, []);
  // Најавата и регистрацијата враќаат токен за сесијата и профил за приказ во апликацијата.
  async function login(mode, body) {
    const result = await api(`/auth/${mode}`, { method: 'POST', body, anonymous: true });
    sessionStorage.setItem('pateka-token', result.token);
    setUser(result.user);
  }
  // Одјавата го брише токенот од sessionStorage и ја поставува состојбата user на null.
  function logout() {
    sessionStorage.removeItem('pateka-token');
    setUser(null);
  }
  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
