import { createContext, useContext, useState, useCallback } from 'react';
import client from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('icst_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = useCallback(async (email, password, role) => {
    const { data } = await client.post('/auth/login', { email, password, role });
    localStorage.setItem('icst_token', data.token);
    localStorage.setItem('icst_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('icst_token');
    localStorage.removeItem('icst_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
