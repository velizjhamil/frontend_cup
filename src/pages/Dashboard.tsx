import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Lock,
  PlayCircle,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { fetchQuestions, getAttemptsHistory, getStudyRecommendations, getWeakPoints } from '../api/client';
import { Alert } from '../components/Alert';
import { AttemptHistoryChart } from '../components/AttemptHistoryChart';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { ProgressRing } from '../components/ProgressRing';
import { SubjectChip } from '../components/SubjectChip';
import { getSessionUser, useSession } from '../lib/auth-client';
import { buttonStyles } from '../lib/buttonStyles';
import { cn } from '../lib/cn';
import { db } from '../lib/db';
import { OFFICIAL_EXAM_MINUTES, OFFICIAL_EXAM_SIZE } from '../lib/examGenerator';
import { useExamStore } from '../store/useExamStore';
import { useGuestStore } from '../store/useGuestStore';
import { useSimulationStore } from '../store/useSimulationStore';
import type { AttemptHistoryItem, RecommendationsData, WeakPointsData } from '../types/attempt';

function formatLastSynced(timestamp: number | null): string {
  if (!timestamp) return 'Nunca';
  return new Date(timestamp).toLocaleString('es-BO', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Barras de error: ámbar suave para tasas bajas y rojo para las altas, siempre
 * con el porcentaje en texto oscuro para mantener contraste AA.
 */
function errorBarClass(errorRate: number): string {
  if (errorRate >= 70) return 'bg-danger';
  if (errorRate >= 40) return 'bg-warning';
  return 'bg-warning/60';
}

type SectionHeaderProps = {
  title: string;
  description: string;
  aside?: ReactNode;
};

function SectionHeader({ title, description, aside }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-bold tracking-tight text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {aside}
    </div>
  );
}

type StatRowProps = {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  action?: ReactNode;
};

function StatRow({ icon: Icon, label, value, hint, action }: StatRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-muted/40 px-3.5 py-3">
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary shadow-sm">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
        <dd className="mt-0.5">
          <span className="block font-display text-lg font-extrabold leading-tight text-foreground tabular-nums">
            {value}
          </span>
          {hint && (
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{hint}</span>
          )}
        </dd>
      </div>
      {action}
    </div>
  );
}

/**
 * Pantalla 3 de docs/PRODUCT.md: identidad del usuario, estado del banco
 * offline, accesos al simulacro/práctica y sección "Mis Puntos Débiles".
 */
export default function Dashboard() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  /**
   * `useSession` puede devolver `null`, un objeto todavía sin `user` mientras
   * hidrata o incluso un payload inesperado si el proxy falla. `getSessionUser`
   * valida la estructura antes de leer `user?.name` o `user?.email`.
   */
  const user = getSessionUser(session);
  const userId = user?.id ?? null;
  const isGuest = useGuestStore((state) => state.isGuest);

  const { isSyncing, lastSynced, questionCount, error, syncBank, loadLocalCount } = useExamStore();
  const startSimulation = useSimulationStore((state) => state.startSimulation);
  const isSimulationRunning = useSimulationStore((state) => state.status === 'running');

  const [weakPoints, setWeakPoints] = useState<WeakPointsData | null>(null);
  const [isLoadingWeakPoints, setIsLoadingWeakPoints] = useState(false);
  const [weakPointsError, setWeakPointsError] = useState<string | null>(null);
  const [isStartingWeakRetry, setIsStartingWeakRetry] = useState(false);
  const [recommendations, setRecommendations] = useState<RecommendationsData | null>(null);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null);
  const [attemptsHistory, setAttemptsHistory] = useState<AttemptHistoryItem[] | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    void loadLocalCount();
  }, [loadLocalCount]);

  useEffect(() => {
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset existente al cerrar sesion
      setWeakPoints(null);
      setWeakPointsError(null);
      return;
    }

    let cancelled = false;
    setIsLoadingWeakPoints(true);
    setWeakPointsError(null);

    void (async () => {
      try {
        const data = await getWeakPoints();
        if (!cancelled) {
          setWeakPoints(data);
        }
      } catch (err) {
        if (!cancelled) {
          setWeakPointsError(
            err instanceof Error ? err.message : 'No se pudieron cargar tus puntos débiles.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingWeakPoints(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset existente al cerrar sesion
      setAttemptsHistory(null);
      setHistoryError(null);
      return;
    }

    let cancelled = false;
    setIsLoadingHistory(true);
    setHistoryError(null);

    void (async () => {
      try {
        const items = await getAttemptsHistory();
        if (!cancelled) {
          setAttemptsHistory(items);
        }
      } catch (err) {
        if (!cancelled) {
          setHistoryError(
            err instanceof Error ? err.message : 'No se pudo cargar tu historial de simulacros.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingHistory(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleRetryWeakPoints = async () => {
    if (!weakPoints || weakPoints.failedQuestionIds.length === 0 || isStartingWeakRetry) {
      return;
    }

    setIsStartingWeakRetry(true);
    setWeakPointsError(null);

    try {
      const localBank = await db.questions.toArray();
      const sourceBank = localBank.length > 0 ? localBank : await fetchQuestions({ faculty: 'ficct' });
      const started = startSimulation(sourceBank, {
        mode: 'retry',
        failedQuestionIds: weakPoints.failedQuestionIds,
      });

      if (!started) {
        setWeakPointsError('Descargá el banco o intentá de nuevo para repasar tus puntos débiles.');
        return;
      }

      navigate('/simulation');
    } catch (err) {
      setWeakPointsError(
        err instanceof Error ? err.message : 'No se pudo iniciar el repaso de puntos débiles.',
      );
    } finally {
      setIsStartingWeakRetry(false);
    }
  };

  const handleAskRecommendations = async () => {
    if (isLoadingRecommendations) return;

    setIsLoadingRecommendations(true);
    setRecommendationsError(null);

    try {
      const data = await getStudyRecommendations();
      setRecommendations(data);
    } catch (err) {
      setRecommendationsError(
        err instanceof Error ? err.message : 'No se pudo generar tu plan de estudio.',
      );
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const firstName = user?.name?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hola, ${firstName}` : 'Hola, Invitado';
  const subtitle = user
    ? 'Este es tu resumen de preparación para el CUP.'
    : 'Tus intentos se guardan solo en este dispositivo.';
  const hasBank = questionCount > 0;
  const averageValue =
    attemptsHistory && attemptsHistory.length > 0
      ? attemptsHistory.reduce((sum, item) => sum + item.percentage, 0) / attemptsHistory.length
      : null;
  const averagePercentage = averageValue === null ? '—' : `${averageValue.toFixed(1)}%`;
  const topicsToReinforce = weakPoints?.failedQuestionIds.length ?? 0;
  const accountOnlyHint = (
    <span className="inline-flex items-center gap-1">
      <Lock className="h-3 w-3" aria-hidden="true" /> Requiere cuenta
    </span>
  );

  const syncButton = (
    <button
      type="button"
      onClick={() => void syncBank()}
      disabled={isSyncing}
      className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-bold text-primary transition-colors duration-150 hover:border-secondary hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <RefreshCw className={cn('h-3.5 w-3.5', isSyncing && 'animate-spin')} aria-hidden="true" />
      {isSyncing ? 'Sincronizando' : hasBank ? 'Actualizar' : 'Descargar'}
    </button>
  );

  const bankHint = error ? (
    <span className="text-danger-strong">{error}</span>
  ) : (
    `Sincronizado: ${formatLastSynced(lastSynced)}`
  );

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-8">
        {/* 1. Bienvenida */}
        <header className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            {greeting}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </header>

        {isGuest && !user && (
          <Alert
            tone="warning"
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>Estás como invitado: tu historial y tus estadísticas no se guardan en la nube.</p>
            <Link
              to="/login"
              className="shrink-0 font-bold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Crear una cuenta
            </Link>
          </Alert>
        )}

        {/* 2. Progreso primero */}
        {user ? (
          <section aria-label="Tu progreso" className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            <Card className="flex flex-col gap-4 p-5 md:p-6 lg:col-span-7">
              <SectionHeader
                title="Mi progreso"
                description="Porcentaje de aciertos por simulacro, del más antiguo al más reciente"
                aside={
                  !isLoadingHistory && !historyError ? (
                    <Badge tone="primary" className="shrink-0">
                      Promedio {averagePercentage}
                    </Badge>
                  ) : undefined
                }
              />
              {isLoadingHistory && (
                <p className="text-sm text-muted-foreground">Cargando tu historial de simulacros…</p>
              )}
              {historyError && (
                <Alert tone="danger" role="alert">
                  {historyError}
                </Alert>
              )}
              {!isLoadingHistory && !historyError && (
                <AttemptHistoryChart data={attemptsHistory ?? []} />
              )}
            </Card>

            <Card className="flex flex-col justify-between gap-5 p-5 md:p-6 lg:col-span-5">
              <div className="flex flex-col items-center pt-1">
                <ProgressRing
                  value={averageValue}
                  size={172}
                  strokeWidth={14}
                  ariaLabel={
                    averageValue === null
                      ? 'Sin promedio de aciertos todavía'
                      : averageValue.toFixed(1) + '% de promedio de aciertos'
                  }
                >
                  <span className="font-display text-4xl font-extrabold tabular-nums text-foreground">
                    {isLoadingHistory ? '…' : averagePercentage}
                  </span>
                  <span className="mt-0.5 max-w-24 text-xs font-semibold leading-tight text-muted-foreground">
                    promedio de aciertos
                  </span>
                </ProgressRing>
              </div>

              <dl className="space-y-2.5">
                <StatRow
                  icon={CheckCircle2}
                  label="Simulacros realizados"
                  value={isLoadingHistory ? '…' : (attemptsHistory?.length ?? 0)}
                  hint="Guardados en tu cuenta"
                />
                <StatRow
                  icon={Target}
                  label="Temas a reforzar"
                  value={isLoadingWeakPoints ? '…' : topicsToReinforce}
                  hint={
                    topicsToReinforce > 0
                      ? 'Preguntas falladas para repasar'
                      : 'Sin errores pendientes'
                  }
                />
                <StatRow
                  icon={Database}
                  label="Banco offline"
                  value={
                    <>
                      {questionCount}
                      <span className="ml-1 text-sm font-semibold text-muted-foreground">
                        preguntas
                      </span>
                    </>
                  }
                  hint={bankHint}
                  action={syncButton}
                />
              </dl>
            </Card>
          </section>
        ) : (
          <section aria-label="Progreso" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="flex flex-col items-start gap-4 p-6 md:p-7 lg:col-span-7">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <TrendingUp className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                  Progreso y puntos débiles
                </h2>
                <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Con una cuenta ves tu evolución, los temas a reforzar y un plan de estudio con IA.
                </p>
              </div>
              <Link
                to="/login"
                className={buttonStyles({ className: 'w-full sm:w-auto sm:px-6' })}
              >
                Iniciar sesión
              </Link>
            </Card>

            <Card className="flex flex-col justify-center gap-3 p-5 md:p-6 lg:col-span-5">
              <p className="text-xs font-semibold text-muted-foreground">
                {accountOnlyHint}
              </p>
              <dl>
                <StatRow
                  icon={Database}
                  label="Banco offline"
                  value={
                    <>
                      {questionCount}
                      <span className="ml-1 text-sm font-semibold text-muted-foreground">
                        preguntas
                      </span>
                    </>
                  }
                  hint={bankHint}
                  action={syncButton}
                />
              </dl>
            </Card>
          </section>
        )}

        {/* 3. Acciones */}
        <section aria-label="Empezar a practicar" className="grid gap-5 md:grid-cols-5">
          <div className="study-hero relative flex flex-col justify-between gap-5 overflow-hidden rounded-3xl p-5 shadow-card sm:flex-row sm:items-center md:col-span-3 md:p-6">
            <div aria-hidden="true" className="study-dots pointer-events-none absolute inset-0 opacity-50" />
            <div className="relative min-w-0">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white">
                <PlayCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Simulacro Oficial CUP
              </h2>
              <p className="mt-1 text-sm text-brand-100">
                {OFFICIAL_EXAM_SIZE} preguntas en {OFFICIAL_EXAM_MINUTES} minutos,
                {' '}como en el examen oficial.
              </p>
            </div>

            <div className="relative shrink-0">
              {isSimulationRunning ? (
                <Link to="/simulation" className={buttonStyles({ variant: 'inverse', size: 'lg' })}>
                  <PlayCircle className="h-5 w-5" aria-hidden="true" />
                  Continuar simulacro en curso
                </Link>
              ) : hasBank ? (
                <Link
                  to="/simulation?mode=official"
                  className={buttonStyles({ variant: 'inverse', size: 'lg' })}
                >
                  <PlayCircle className="h-5 w-5" aria-hidden="true" />
                  Rendir simulacro oficial
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="inverse"
                  size="lg"
                  onClick={() => void syncBank()}
                  disabled={isSyncing}
                >
                  <Database className="h-5 w-5" aria-hidden="true" />
                  {isSyncing ? 'Descargando banco…' : 'Descargar banco para empezar'}
                </Button>
              )}
            </div>
          </div>

          <Card className="flex flex-col gap-4 p-5 md:col-span-2 md:p-6">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-primary">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                Práctica personalizada por materia
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Elegí materia, cantidad de preguntas y dificultad para entrenar a tu ritmo.
              </p>
            </div>
            {hasBank ? (
              <Link
                to="/simulation?mode=practice"
                className={buttonStyles({ variant: 'outline', className: 'mt-auto' })}
              >
                Configurar práctica
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <p className="mt-auto text-xs font-semibold text-muted-foreground">
                Descargá el banco para practicar.
              </p>
            )}
          </Card>
        </section>

        {/* 4. Mis Puntos Débiles */}
        {user && (
          <Card className="space-y-5 p-5 md:p-6">
            <SectionHeader
              title="Mis Puntos Débiles"
              description="Temas con mayor tasa de error en tus simulacros"
              aside={
                topicsToReinforce > 0 ? (
                  <Badge tone="warning" className="shrink-0">
                    {topicsToReinforce} a reforzar
                  </Badge>
                ) : undefined
              }
            />

            {isLoadingWeakPoints && (
              <p className="text-sm text-muted-foreground">
                Analizando tu historial de respuestas…
              </p>
            )}
            {weakPointsError && (
              <Alert tone="danger" role="alert">
                {weakPointsError}
              </Alert>
            )}

            {!isLoadingWeakPoints && !weakPointsError && weakPoints && (
              <>
                {weakPoints.byTopic.length === 0 && (
                  <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                    {weakPoints.totalAnswersAnalyzed === 0
                      ? 'Todavía no hay simulacros guardados en tu cuenta para detectar puntos débiles.'
                      : '¡Impecable! No registrás errores en tus intentos guardados.'}
                  </p>
                )}

                {weakPoints.byTopic.length > 0 && (
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-4">
                      <ul className="space-y-3.5">
                        {weakPoints.byTopic.slice(0, 5).map((topicItem) => (
                          <li
                            key={`${topicItem.subjectCode}-${topicItem.topic}`}
                            className="space-y-2"
                          >
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <div className="flex min-w-0 flex-wrap items-center gap-2">
                                <span className="truncate font-semibold text-foreground">
                                  {topicItem.topic}
                                </span>
                                <SubjectChip
                                  subjectCode={topicItem.subjectCode}
                                  subjectName={topicItem.subjectName}
                                />
                              </div>
                              <span className="shrink-0 text-sm font-bold text-foreground tabular-nums">
                                {topicItem.errorRate}%
                                <span className="ml-1 font-normal text-muted-foreground">
                                  ({topicItem.wrongCount}/{topicItem.totalSeen})
                                </span>
                              </span>
                            </div>
                            <div
                              className="h-2 overflow-hidden rounded-full bg-muted"
                              role="meter"
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={topicItem.errorRate}
                              aria-label={`Error en ${topicItem.topic}`}
                            >
                              <div
                                className={cn('h-full rounded-full', errorBarClass(topicItem.errorRate))}
                                style={{ width: `${Math.min(topicItem.errorRate, 100)}%` }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>

                      {weakPoints.failedQuestionIds.length > 0 && (
                        <Button
                          type="button"
                          onClick={() => void handleRetryWeakPoints()}
                          disabled={isStartingWeakRetry}
                          className="w-full"
                        >
                          <Target className="h-4 w-4" aria-hidden="true" />
                          {isStartingWeakRetry
                            ? 'Preparando repaso…'
                            : `Repasar mis puntos débiles (${weakPoints.failedQuestionIds.length})`}
                        </Button>
                      )}
                    </div>

                    {weakPoints.byQuestion.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-bold text-muted-foreground">
                          Preguntas más falladas
                        </h3>
                        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
                          {weakPoints.byQuestion.slice(0, 3).map((q) => (
                            <li key={q.questionId} className="space-y-1.5 px-3.5 py-3 text-sm">
                              <div className="flex items-center justify-between gap-2">
                                <SubjectChip subjectName={q.subjectName} />
                                <span className="shrink-0 text-xs font-bold text-danger-strong tabular-nums">
                                  {q.wrongCount} {q.wrongCount === 1 ? 'error' : 'errores'}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">{q.topic}</p>
                              <div className="line-clamp-2 text-foreground">
                                <MarkdownRenderer content={q.statementMd} variant="inline" />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3 border-t border-border pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleAskRecommendations()}
                    disabled={isLoadingRecommendations}
                    className="w-full"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {isLoadingRecommendations
                      ? 'Generando plan de estudio…'
                      : 'Pedir plan de estudio a la IA'}
                  </Button>
                  {recommendationsError && (
                    <Alert tone="danger" role="alert">
                      {recommendationsError}
                    </Alert>
                  )}
                  {recommendations && (
                    <div className="rounded-2xl bg-muted/60 p-4 text-sm">
                      <MarkdownRenderer content={recommendations.recommendationsMd} />
                    </div>
                  )}
                </div>
              </>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
