import { Navigate, Outlet } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { getSessionUser, useSession } from '../lib/auth-client';
import { useGuestStore } from '../store/useGuestStore';

/**
 * Equivalente en el cliente al middleware del backend: si no hay sesión ni
 * modo invitado, no se renderiza la ruta protegida (dashboard, historial).
 */
export function RequireSession() {
  const { data: session, isPending } = useSession();
  const isGuest = useGuestStore((state) => state.isGuest);
  const user = getSessionUser(session);

  if (isGuest) {
    return <Outlet />;
  }

  if (isPending) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <GraduationCap className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold">Cargando…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
