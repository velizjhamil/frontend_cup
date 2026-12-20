import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  History as HistoryIcon,
  LogIn,
  Plus,
} from 'lucide-react';
import { getAttemptsHistory } from '../api/client';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { getSessionUser, useSession } from '../lib/auth-client';
import type { AttemptHistoryItem } from '../types/attempt';

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function isPassedAttempt(item: AttemptHistoryItem): boolean {
  return item.score >= 20 || item.percentage >= 50;
}

/**
 * Pantalla de historial de simulacros del usuario autenticado (`GET /api/attempts`).
 * En modo invitado muestra la invitación a crear cuenta para guardar historial en la nube.
 */
export default function History() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const user = getSessionUser(session);

  const [attempts, setAttempts] = useState<AttemptHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setError(null);

    try {
      const items = await getAttemptsHistory();
      setAttempts(items);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo cargar el historial de simulacros.';
      console.error('[historial] Error al cargar intentos:', err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- comportamiento existente
    void loadHistory();
  }, [loadHistory]);

  if (!user) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4 py-10">
        <EmptyState
          icon={HistoryIcon}
          title="Historial de simulacros"
          description="Estás navegando en modo invitado. Iniciá sesión o creá una cuenta para guardar y revisar tu historial de simulacros a lo largo del tiempo."
          action={
            <>
              <p className="text-sm font-bold text-primary">Disponible con tu cuenta</p>
              <Button type="button" onClick={() => navigate('/login')}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Iniciar sesión o crear cuenta
              </Button>
            </>
          }
          footer={
            <Link
              to="/dashboard"
              className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
            >
              Volver al dashboard
            </Link>
          }
        />
      </div>
    );
  }

  const totalAttempts = attempts.length;
  const averagePercentage =
    totalAttempts > 0
      ? Math.round(
          (attempts.reduce((acc, item) => acc + item.percentage, 0) / totalAttempts) * 100,
        ) / 100
      : 0;

  return (
    <div className="min-h-full bg-background pb-12">
      <div className="mx-auto max-w-4xl space-y-5 px-4 pt-6 sm:px-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Mi historial de simulacros
            </h1>
            <p className="mt-1 truncate text-sm text-muted-foreground">{user.name || user.email}</p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 self-start rounded-2xl px-3 text-sm font-bold text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 sm:self-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al dashboard
          </Link>
        </header>

        <div className="space-y-5">
          {totalAttempts > 0 && (
            <dl className="grid grid-cols-2 gap-3 sm:max-w-md">
              <Card className="p-4">
                <dt className="text-xs font-semibold text-muted-foreground">Simulacros rendidos</dt>
                <dd className="mt-1 font-display text-3xl font-extrabold tabular-nums text-foreground">
                  {totalAttempts}
                </dd>
              </Card>
              <Card className="p-4">
                <dt className="text-xs font-semibold text-muted-foreground">Promedio general</dt>
                <dd className="mt-1 font-display text-3xl font-extrabold tabular-nums text-foreground">
                  {averagePercentage}%
                </dd>
              </Card>
            </dl>
          )}

          {isLoading && (
            <div role="status" className="space-y-3">
              <span className="sr-only">Cargando tu historial…</span>
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-3xl border border-border bg-muted/70"
                />
              ))}
            </div>
          )}

          {error && (
            <div className="space-y-3">
              <Alert tone="danger" role="alert">
                {error}
              </Alert>
              <Button type="button" className="sm:w-auto" onClick={() => void loadHistory()}>
                Reintentar
              </Button>
            </div>
          )}

          {!isLoading && !error && attempts.length === 0 && (
            <EmptyState
              icon={ClipboardList}
              title="Todavía no rendiste ningún simulacro"
              description="Cuando termines un simulacro con esta cuenta, acá vas a ver tu nota, el porcentaje y el acceso a la revisión."
              action={
                <Button type="button" onClick={() => navigate('/simulation')}>
                  Rendir mi primer simulacro
                </Button>
              }
            />
          )}

          {!isLoading && !error && attempts.length > 0 && (
            <>
              <ul className="space-y-3 md:hidden">
                {attempts.map((item) => {
                  const passed = isPassedAttempt(item);
                  return (
                    <li key={item.id}>
                      <Card className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-muted-foreground">
                              {formatDate(item.createdAt)}
                            </p>
                            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
                              {item.score}
                              <span className="text-base font-semibold text-muted-foreground">
                                {' '}/ {item.totalQuestions}
                              </span>
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {item.percentage}% de aciertos
                            </p>
                          </div>
                          <Badge tone={passed ? 'success' : 'danger'}>
                            {passed ? 'Aprobado' : 'Reprobado'}
                          </Badge>
                        </div>
                        <Link
                          to={`/history/${item.id}`}
                          className="mt-4 inline-flex min-h-11 w-full items-center justify-between rounded-2xl bg-muted px-4 text-sm font-bold text-primary transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
                        >
                          Ver revisión
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Card>
                    </li>
                  );
                })}
              </ul>

              <Card className="hidden overflow-hidden md:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-xs font-bold text-muted-foreground">
                        <th className="px-4 py-3 font-bold">Fecha</th>
                        <th className="px-4 py-3 font-bold">Nota</th>
                        <th className="px-4 py-3 font-bold">Porcentaje</th>
                        <th className="px-4 py-3 font-bold">Estado</th>
                        <th className="px-4 py-3 text-right font-bold">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {attempts.map((item) => {
                        const passed = isPassedAttempt(item);

                        return (
                          <tr key={item.id} className="transition-colors hover:bg-muted/40">
                            <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">
                              {formatDate(item.createdAt)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-display font-bold text-foreground tabular-nums">
                              {item.score} / {item.totalQuestions}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-foreground tabular-nums">
                              {item.percentage}%
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <Badge tone={passed ? 'success' : 'danger'}>
                                {passed ? 'Aprobado' : 'Reprobado'}
                              </Badge>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <Link
                                to={`/history/${item.id}`}
                                className="inline-flex items-center gap-1 rounded-lg font-bold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
                              >
                                Ver revisión
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}

          {!isLoading && attempts.length > 0 && (
            <div className="pt-1 sm:flex sm:justify-end">
              <Button
                type="button"
                className="sm:w-auto sm:px-5"
                onClick={() => navigate('/simulation')}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nuevo simulacro
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
