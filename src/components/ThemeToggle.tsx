import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { getThemeSnapshot, subscribeTheme, toggleTheme, type Theme } from '../lib/theme';
import { cn } from '../lib/cn';

type ThemeToggleProps = {
  /** `onDark` para fondos oscuros (héroe de marca); `surface` para el resto. */
  tone?: 'onDark' | 'surface';
  className?: string;
};

export function ThemeToggle({ tone = 'surface', className }: ThemeToggleProps) {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, getThemeSnapshot, () => 'light');
  const isDark = theme === 'dark';
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        tone === 'onDark'
          ? 'text-white/80 hover:bg-white/10 hover:text-white'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        className,
      )}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
    </button>
  );
}
