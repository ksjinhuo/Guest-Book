import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeName = 'orange' | 'rose' | 'blue' | 'emerald' | 'violet';

export const THEMES: Record<ThemeName, { label: string; color: string }> = {
  orange: { label: '橙金', color: '#F59E0B' },
  rose:   { label: '玫瑰', color: '#F43F5E' },
  blue:   { label: '海蓝', color: '#3B82F6' },
  emerald:{ label: '翡翠', color: '#10B981' },
  violet: { label: '紫罗兰', color: '#8B5CF6' },
};

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'orange', setTheme: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(() => {
    const saved = localStorage.getItem('bb-theme') as ThemeName | null;
    return saved && saved in THEMES ? saved : 'orange';
  });

  const setTheme = (t: ThemeName) => {
    setThemeState(t);
    localStorage.setItem('bb-theme', t);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
