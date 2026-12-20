import { useEffect, useState } from 'react';
import { THEMES } from '../utils/constants.js';

const STORAGE_KEY = 'pulse.theme';

/** Current theme, applied as <html data-theme="..."> and saved in localStorage. */
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    const current = document.documentElement.dataset.theme;
    return THEMES.some((t) => t.id === current) ? current : 'dark';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage unavailable: the theme still applies for this visit.
    }
  }, [theme]);

  return [theme, setTheme];
}
