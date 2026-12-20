import { Check, Palette } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useDismiss } from '../hooks/useDismiss.js';
import { useTheme } from '../hooks/useTheme.js';
import { THEMES } from '../utils/constants.js';

export function ThemeSelector() {
  const [theme, setTheme] = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        className="icon-button"
        aria-label="Change theme"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Theme"
        onClick={() => setOpen((value) => !value)}
      >
        <Palette size={18} aria-hidden="true" />
      </button>

      {open && (
        <div className="dropdown__menu" role="menu" aria-label="Theme">
          <p className="dropdown__label">Theme</p>
          {THEMES.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={theme === option.id}
              className="dropdown__item"
              data-theme-option={option.id}
              onClick={() => {
                setTheme(option.id);
                close();
              }}
            >
              <span
                className="theme-swatch"
                style={{ '--swatch-bg': option.swatch[0], '--swatch-accent': option.swatch[1] }}
                aria-hidden="true"
              />
              <span className="dropdown__item-label">{option.label}</span>
              {theme === option.id && <Check size={16} className="dropdown__check" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
