import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useBlocker, useNavigate } from 'react-router-dom';
import {
  Bot,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { getSessionUser, signOut, useSession } from '../../lib/auth-client';
import { cn } from '../../lib/cn';
import { useGuestStore } from '../../store/useGuestStore';
import { useSimulationStore } from '../../store/useSimulationStore';
import { NetworkStatus } from '../NetworkStatus';
import { ThemeToggle } from '../ThemeToggle';

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

const NAV_ITEMS: readonly NavItem[] = [
  {
    to: '/dashboard',
    label: 'Inicio',
    icon: LayoutDashboard,
  },
  {
    to: '/simulation',
    label: 'Simulacro',
    icon: ClipboardList,
  },
  {
    to: '/history',
    label: 'Historial',
    icon: History,
  },
  {
    to: '/tutor',
    label: 'Tutor IA',
    icon: Bot,
  },
];

const DESKTOP_QUERY = '(min-width: 768px)';
const COLLAPSED_STORAGE_KEY = 'cup-sidebar-collapsed';

function subscribeDesktop(onChange: () => void): () => void {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getIsDesktop(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeCollapsed(value: boolean): void {
  try {
    window.localStorage.setItem(COLLAPSED_STORAGE_KEY, value ? '1' : '0');
  } catch {
    // Preferencia visual: si el storage falla, solo no se recuerda.
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || '?';
}

/**
 * Layout de las pantallas autenticadas (o en modo invitado): header fijo,
 * sidebar colapsable en desktop y drawer deslizable en móvil.
 *
 * Mientras hay un simulacro en curso, salir de `/simulation` pide
 * confirmación. El progreso no se pierde (vive en el store y en IndexedDB),
 * pero el cronómetro sigue corriendo porque se calcula desde `startTime`.
 */
export function AppLayout() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const user = getSessionUser(session);
  const isGuest = useGuestStore((state) => state.isGuest);
  const leaveGuest = useGuestStore((state) => state.leaveGuest);
  const isSimulationRunning = useSimulationStore((state) => state.status === 'running');

  const isDesktop = useSyncExternalStore(subscribeDesktop, getIsDesktop);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed);
  const signOutAfterLeaveRef = useRef(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isSimulationRunning &&
      currentLocation.pathname === '/simulation' &&
      nextLocation.pathname !== '/simulation',
  );

  const closeMobile = useCallback(() => setIsMobileOpen(false), []);

  // El drawer solo existe en móvil: en desktop se ignora el flag para que el
  // overlay no quede activo de fondo al agrandar la ventana.
  const isDrawerOpen = !isDesktop && isMobileOpen;

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen]);

  const handleToggleMenu = () => {
    if (isDesktop) {
      setIsCollapsed((current) => {
        writeCollapsed(!current);
        return !current;
      });
      return;
    }
    setIsMobileOpen((current) => !current);
  };

  const clearSession = async () => {
    if (user !== null) {
      try {
        await signOut();
      } catch (err) {
        console.error('[auth] Error al cerrar sesión:', err);
      }
    }
    leaveGuest();
  };

  const handleSignOut = async () => {
    closeMobile();
    // Con un simulacro en curso, la navegación pasa primero por el diálogo
    // de confirmación; la sesión se cierra recién si el alumno acepta salir.
    if (isSimulationRunning) {
      signOutAfterLeaveRef.current = true;
      navigate('/');
      return;
    }
    await clearSession();
    navigate('/');
  };

  const handleSignIn = () => {
    closeMobile();
    navigate('/login');
  };

  const handleConfirmLeave = () => {
    const shouldSignOut = signOutAfterLeaveRef.current;
    signOutAfterLeaveRef.current = false;
    blocker.proceed?.();
    if (shouldSignOut) void clearSession();
  };

  const handleCancelLeave = () => {
    signOutAfterLeaveRef.current = false;
    blocker.reset?.();
  };

  const displayName = user?.name || user?.email || 'Invitado';
  const isMenuExpanded = isDesktop ? !isCollapsed : isDrawerOpen;
  const collapsedDesktop = isDesktop && isCollapsed;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <NetworkStatus variant="inline" />

      <header className="z-40 flex h-14 shrink-0 items-center gap-1 border-b border-border bg-card px-2 text-foreground sm:gap-2 sm:px-3">
        <button
          type="button"
          onClick={handleToggleMenu}
          aria-label={isMenuExpanded ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={isMenuExpanded}
          aria-controls="app-sidebar"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {isDrawerOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <Link
          to="/dashboard"
          onClick={closeMobile}
          className="flex items-center gap-2 rounded-lg px-1 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <GraduationCap
            className="hidden h-[18px] w-[18px] shrink-0 text-primary md:block"
            aria-hidden="true"
          />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-foreground sm:text-base">
            Simulacro CUP
          </span>
          <span className="hidden items-center gap-2 lg:flex">
            <span aria-hidden="true" className="h-4 w-px bg-border" />
            <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
              FICCT UAGRM
            </span>
          </span>
        </Link>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <ThemeToggle tone="surface" />
          {user && (
            <div className="hidden items-center gap-2 pl-1 md:flex" title={user.email}>
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
              >
                {getInitials(displayName)}
              </span>
              <span className="hidden max-w-36 truncate text-sm font-medium text-foreground lg:block">
                {displayName}
              </span>
            </div>
          )}
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div
          aria-hidden="true"
          onClick={closeMobile}
          className={cn(
            'absolute inset-0 z-30 bg-scrim/50 transition-opacity duration-200 md:hidden',
            isDrawerOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          )}
        />

        <aside
          id="app-sidebar"
          aria-label="Menú principal"
          inert={!isDesktop && !isDrawerOpen}
          className={cn(
            'absolute inset-y-0 left-0 z-40 flex w-64 max-w-[82vw] flex-col border-r border-border bg-card transition-[transform,width] duration-200 ease-out md:static md:max-w-none md:translate-x-0',
            isDrawerOpen ? 'translate-x-0' : '-translate-x-full',
            isCollapsed ? 'md:w-[68px]' : 'md:w-64',
          )}
        >
          <nav className="flex-1 overflow-x-hidden overflow-y-auto px-2 py-3">
            <p
              className={cn(
                'px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground',
                collapsedDesktop && 'sr-only',
              )}
            >
              Menú
            </p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const isRunningItem = to === '/simulation' && isSimulationRunning;
                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={closeMobile}
                      title={collapsedDesktop ? label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                          collapsedDesktop && 'md:justify-center md:px-0',
                          isActive
                            ? 'bg-muted text-foreground'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )
                      }
                    >
                      <span className="relative shrink-0">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                        {isRunningItem && (
                          <span className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-warning ring-2 ring-card" />
                        )}
                      </span>
                      <span className={cn('min-w-0 truncate', collapsedDesktop && 'sr-only')}>
                        {label}
                        {isRunningItem && <span className="sr-only"> (en curso)</span>}
                      </span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-t border-border px-2 py-3">
            {user ? (
              <>
                {!collapsedDesktop && (
                  <div className="mb-2 flex items-center gap-2.5 px-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
                    >
                      {getInitials(displayName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {displayName}
                      </span>
                      {user.email && user.email !== displayName && (
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      )}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  title={collapsedDesktop ? 'Cerrar sesión' : undefined}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    collapsedDesktop && 'md:justify-center md:px-0',
                  )}
                >
                  <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span className={collapsedDesktop ? 'sr-only' : ''}>Cerrar sesión</span>
                </button>
              </>
            ) : (
              <>
                <p
                  className={cn(
                    'px-3 pb-2 text-xs font-medium text-muted-foreground',
                    collapsedDesktop && 'sr-only',
                  )}
                >
                  {isGuest ? 'Invitado' : 'Sin sesión'}
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  title={collapsedDesktop ? 'Iniciar sesión' : undefined}
                  className={cn(
                    'flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    collapsedDesktop && 'md:px-0',
                  )}
                >
                  <LogIn className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span className={collapsedDesktop ? 'sr-only' : ''}>Iniciar sesión</span>
                </button>
              </>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      {blocker.state === 'blocked' && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-scrim/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-simulation-title"
            aria-describedby="leave-simulation-description"
            className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-pop"
          >
            <h2
              id="leave-simulation-title"
              className="text-base font-semibold tracking-tight text-foreground"
            >
              ¿Salir del simulacro?
            </h2>
            <p
              id="leave-simulation-description"
              className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
            >
              Tus respuestas quedan guardadas y se puede retomar el examen desde «Simulacro» en el menú. El cronómetro sigue corriendo mientras estés fuera.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleConfirmLeave}
                className="h-10 rounded-lg border border-border px-4 text-sm font-medium text-danger-strong transition-colors hover:bg-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                Salir igual
              </button>
              <button
                type="button"
                autoFocus
                onClick={handleCancelLeave}
                className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                Seguir en el simulacro
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
