import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

type ThemeContextType = {
  theme: Theme;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const switching = useRef(false);
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('sympra_theme') as Theme) || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sympra_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    if (switching.current) return;
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const applyTheme = () => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      flushSync(() => setTheme(nextTheme));
    };
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyTheme();
      return;
    }
    switching.current = true;
    document.documentElement.setAttribute('data-theme-transition', nextTheme);
    const transition = document.startViewTransition(applyTheme);
    void transition.finished.catch(() => {}).finally(() => {
      switching.current = false;
      document.documentElement.removeAttribute('data-theme-transition');
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
