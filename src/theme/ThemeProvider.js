import React, { createContext, useContext, useMemo, useState } from 'react';
import { darkColors, lightColors } from './tokens';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState('light');
  const value = useMemo(() => ({
    mode,
    colors: mode === 'light' ? lightColors : darkColors,
    toggleTheme: () => setMode((current) => current === 'light' ? 'dark' : 'light'),
    setTheme: (nextMode) => setMode(nextMode),
  }), [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
  return value;
}
