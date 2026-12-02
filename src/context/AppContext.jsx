import { createContext, useCallback, useContext, useState } from 'react';
import { notifications } from '../data/notifications-data.js';

const AppContext = createContext(null);
export function AppProvider({ children }) {
  const [toast, setToast] = useState('');
  const notify = useCallback(message => { setToast(message); window.setTimeout(() => setToast(''), 2600); }, []);
  return <AppContext.Provider value={{ notifications, toast, notify }}>{children}</AppContext.Provider>;
}
export const useApp = () => useContext(AppContext);
