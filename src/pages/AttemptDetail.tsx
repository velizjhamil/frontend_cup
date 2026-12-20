import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CircleAlert, Loader2, LogIn } from 'lucide-react';
import { getAttemptById } from '../api/client';
import { AttemptReviewView } from '../components/AttemptReviewView';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { getSessionUser, useSession } from '../lib/auth-client';
import { buttonStyles } from '../lib/buttonStyles';
import type { AttemptResultData } from '../types/attempt';

function formatHeaderDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Detalle del intento';
  const formatted = date.toLocaleString('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return `Intento del ${formatted}`;
}

/**
 * Pantalla de detalle histórico (`/history/:id`): muestra la revisión completa
 * de un simulacro pasado y habilita el botón de "Repasar mis errores".
 */
export default function AttemptDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session } = useSession();
  const user = getSessionUser(session);

  const [detail, setDetail] = useState<AttemptResultData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!user || !id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await getAttemptById(id);
      setDetail(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo cargar el detalle del intento.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- comportamiento existente
    void loadDetail();
  }, [loadDetail]);

  if (!user) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4 py-10">
        <EmptyState
          icon={LogIn}
          title="Detalle disponible con tu cuenta"
          description="Iniciá sesión para revisar tus intentos históricos y repasar tus errores."
          action={
            <Button type="button" onClick={() => navigate('/login')}>
              Iniciar sesión
            </Button>
          }
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4 py-10">
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-5 py-4 text-sm font-semibold text-muted-foreground shadow-card"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          Cargando revisión del simulacro…
        </p>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4 py-10">
        <EmptyState
          icon={CircleAlert}
          title="No pudimos abrir este intento"
          description={error ?? 'Intento no encontrado.'}
          action={
            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="button" onClick={() => void loadDetail()}>
                Reintentar
              </Button>
              <Link
                to="/history"
                className={buttonStyles({ variant: 'outline', className: 'min-h-12' })}
              >
                Volver al historial
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <AttemptReviewView
      evaluation={detail}
      headerSubtitle={formatHeaderDate(detail.endTime)}
      secondaryAction={
        <Link
          to="/history"
          className={buttonStyles({ variant: 'outline', className: 'min-h-12' })}
        >
          Volver al historial
        </Link>
      }
    />
  );
}
