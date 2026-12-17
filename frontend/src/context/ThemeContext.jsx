import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

const VALID_THEMES = ['light', 'dark'];

const COMBOS = {
  'azul-rosa':        { primary: '#3b82f6', secondary: '#ec4899', label: 'Azul + Rosa' },
  'verde-naranja':    { primary: '#22c55e', secondary: '#f97316', label: 'Verde + Naranja' },
  'lila-menta':       { primary: '#a78bfa', secondary: '#2dd4bf', label: 'Lila + Menta' },
  'rosa-celeste':     { primary: '#ec4899', secondary: '#0ea5e9', label: 'Rosa + Celeste' },
  'naranja-azul':     { primary: '#f97316', secondary: '#3b82f6', label: 'Naranja + Azul' },
  'menta-lila':       { primary: '#2dd4bf', secondary: '#a78bfa', label: 'Menta + Lila' },
  'verde-lima-negro': { primary: '#84cc16', secondary: '#000000', label: 'Verde Lima + Negro' },
  'blanco-purpura':   { primary: '#ffffff', secondary: '#5e4e88', label: 'Blanco + Púrpura' },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (VALID_THEMES.includes(saved)) return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  const [combo, setCombo] = useState(() => {
    const saved = localStorage.getItem('combo');
    if (saved && COMBOS[saved]) return saved;
    return 'azul-rosa';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    const c = COMBOS[combo] || COMBOS['azul-rosa'];
    document.documentElement.style.setProperty('--primary', c.primary);
    document.documentElement.style.setProperty('--secondary', c.secondary);
    localStorage.setItem('combo', combo);
  }, [combo]);

  const toggleTheme = () =>
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        combo,
        setCombo,
        toggleTheme,
        COMBOS,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}