import React, { createContext, useContext, useState, useEffect } from 'react';

export interface ThemeConfig {
  id: string;
  label: string;
  emoji: string;
  cssTheme: string;
  blobs: [string, string, string];
}

export const PRESETS: ThemeConfig[] = [
  { id: 'sunset',  label: '日落橙', emoji: '🌅', cssTheme: 'orange',  blobs: ['#ff6b35', '#f7931e', '#ff4e6a'] },
  { id: 'ocean',   label: '深海蓝', emoji: '🌊', cssTheme: 'blue',    blobs: ['#667eea', '#764ba2', '#43e97b'] },
  { id: 'sakura',  label: '樱花粉', emoji: '🌸', cssTheme: 'rose',    blobs: ['#f093fb', '#f5576c', '#fdb99b'] },
  { id: 'forest',  label: '森林绿', emoji: '🌿', cssTheme: 'emerald', blobs: ['#11998e', '#38ef7d', '#ace0f9'] },
  { id: 'night',   label: '暗夜紫', emoji: '🌙', cssTheme: 'violet',  blobs: ['#7c3aed', '#4f46e5', '#1e1b4b'] },
];

interface ThemeState {
  preset: ThemeConfig;
  customBlobs: [string, string, string] | null;
}

interface ThemeContextType {
  theme: ThemeState;
  setPreset: (preset: ThemeConfig) => void;
  setCustomBlobs: (blobs: [string, string, string]) => void;
  activeBlobs: [string, string, string];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'bb-theme-v2';

function loadTheme(): ThemeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { preset: PRESETS[0], customBlobs: null };
    const saved = JSON.parse(raw);
    const preset = PRESETS.find(p => p.id === saved.presetId) ?? PRESETS[0];
    return { preset, customBlobs: saved.customBlobs ?? null };
  } catch { return { preset: PRESETS[0], customBlobs: null }; }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeState>(loadTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.preset.cssTheme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ presetId: theme.preset.id, customBlobs: theme.customBlobs }));
    } catch {}
  }, [theme]);

  const setPreset = (preset: ThemeConfig) => setTheme(t => ({ ...t, preset, customBlobs: null }));
  const setCustomBlobs = (blobs: [string, string, string]) => setTheme(t => ({ ...t, customBlobs: blobs }));

  const activeBlobs: [string, string, string] = theme.customBlobs ?? theme.preset.blobs;

  return (
    <ThemeContext.Provider value={{ theme, setPreset, setCustomBlobs, activeBlobs }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
