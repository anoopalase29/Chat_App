import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredJSON, setStoredJSON } from '../services/storageService';
import { darkColors, lightColors } from './tokens';

const PREFERENCES_KEY = 'chat-app:preferences';
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    getStoredJSON(PREFERENCES_KEY, { theme: 'light' })
      .then((preferences) => {
        if (active) setMode(preferences?.theme === 'dark' ? 'dark' : 'light');
      })
      .catch(() => {
        if (active) setMode('light');
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    setStoredJSON(PREFERENCES_KEY, { theme: mode }).catch(() => {});
  }, [mode, ready]);

  const value = useMemo(() => ({
    mode,
    ready,
    colors: mode === 'light' ? lightColors : darkColors,
    toggleTheme: () => setMode((current) => current === 'light' ? 'dark' : 'light'),
    setTheme: (nextMode) => setMode(nextMode === 'dark' ? 'dark' : 'light'),
  }), [mode, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
  return value;
}
