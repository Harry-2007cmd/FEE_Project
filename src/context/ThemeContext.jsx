import { createContext, useCallback, useContext, useEffect, useState } from 'react';
const ThemeContext = createContext(null);
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    let stored = null; try { stored = localStorage.getItem('flexformTheme'); } catch {}
    return stored === 'light' || stored === 'dark' ? stored : window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    let stored = null; try { stored = localStorage.getItem('flexformTheme'); } catch {}
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media || stored === 'light' || stored === 'dark') return undefined;
    const change = event => setTheme(event.matches ? 'dark' : 'light');
    media.addEventListener?.('change', change);
    return () => media.removeEventListener?.('change', change);
  }, [theme]);
  const chooseTheme = useCallback(value => { try { localStorage.setItem('flexformTheme', value); } catch {} setTheme(value); }, []);
  return <ThemeContext.Provider value={{ theme, setTheme: chooseTheme }}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
