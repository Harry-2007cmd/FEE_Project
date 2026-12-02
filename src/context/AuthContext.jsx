import { createContext, useContext, useEffect, useState } from 'react';
import { storage } from '../utils/storage.js';
import '../services/auth.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => window.flexformAuth?.currentUser?.() || storage.get('flexformUser', null));
  useEffect(() => {
    const refresh = () => setUser(window.flexformAuth?.currentUser?.() || storage.get('flexformUser', null));
    window.addEventListener('storage', refresh);
    window.addEventListener('flexform:authchange', refresh);
    refresh();
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener('flexform:authchange', refresh); };
  }, []);
  return <AuthContext.Provider value={{ user, setUser }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

