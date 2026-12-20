import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';
import { cn } from '../lib/cn';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

function getSnapshot(): boolean {
  return navigator.onLine;
}

type NetworkStatusProps = {
  /**
   * `overlay` (por defecto): banner `fixed` sobre la página, para pantallas
   * sin layout (Landing, Login).
   * `inline`: ocupa su lugar en el flujo. Lo usa `AppLayout` arriba del
   * header para empujarlo hacia abajo en vez de taparlo.
   */
  variant?: 'overlay' | 'inline';
};

/**
 * Banner global visible mientras el navegador no tiene conexión. Los intentos
 * terminados offline se encolan en IndexedDB (`src/lib/offlineSync.ts`) y se
 * envían solos al volver la red.
 */
export function NetworkStatus({ variant = 'overlay' }: NetworkStatusProps) {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot);

  if (isOnline) return null;

  const position = variant === 'overlay' ? 'fixed inset-x-0 top-0 z-50' : 'relative z-50 shrink-0';

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        position,
        'flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-sm font-bold text-warning-foreground shadow-sm',
      )}
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      Estás sin conexión. Los simulacros se guardarán localmente.
    </div>
  );
}
