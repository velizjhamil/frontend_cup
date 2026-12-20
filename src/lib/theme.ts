export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'cup-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

let currentTheme: Theme = 'light';
let systemListenerBound = false;
const listeners = new Set<() => void>();

function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function readStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Preferencia visual: si el storage falla, solo no se recuerda.
  }
}

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

function emitChange(): void {
  for (const listener of listeners) listener();
}

/**
 * Inicializa el tema antes de montar React: usa la preferencia guardada o la
 * del sistema. Si el usuario nunca eligió, sigue los cambios del sistema.
 */
export function initTheme(): Theme {
  currentTheme = readStoredTheme() ?? getSystemTheme();
  applyTheme(currentTheme);

  if (!systemListenerBound && typeof window !== 'undefined') {
    systemListenerBound = true;
    window.matchMedia(DARK_QUERY).addEventListener('change', () => {
      if (readStoredTheme() === null) {
        currentTheme = getSystemTheme();
        applyTheme(currentTheme);
        emitChange();
      }
    });
  }

  return currentTheme;
}

export function getThemeSnapshot(): Theme {
  return currentTheme;
}

export function subscribeTheme(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function setTheme(theme: Theme): void {
  currentTheme = theme;
  applyTheme(theme);
  writeStoredTheme(theme);
  emitChange();
}

export function toggleTheme(): void {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}
