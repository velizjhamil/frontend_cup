import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, CircleAlert, Clock, CloudOff, ListChecks, Loader2 } from 'lucide-react';
import { submitAttempt } from '../api/client';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { SubjectChip, SubjectIcon } from '../components/SubjectChip';
import {
  filterPracticeBank,
  getSubjectLabel,
  getSubjectNameByCode,
  inferSubjectCode,
  OFFICIAL_EXAM_MINUTES,
  OFFICIAL_EXAM_SIZE,
  PRACTICE_SECONDS_PER_QUESTION,
  SUBJECT_CATALOG,
  type ExamDifficulty,
  type PracticeCount,
  type SubjectCode,
} from '../lib/examGenerator';
import { buttonStyles } from '../lib/buttonStyles';
import { cn } from '../lib/cn';
import { db } from '../lib/db';
import { queuePendingAttempt } from '../lib/offlineSync';
import { clearPersistedSimulation } from '../lib/simulationPersistence';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useSimulationStore } from '../store/useSimulationStore';
import type { Question } from '../types/question';

/** `3600` → `"60:00"`. */
function formatTime(totalSeconds: number): string {
  const safe = Math.max(totalSeconds, 0);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatDurationText(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds > 0 ? `${minutes} min ${seconds} s` : `${minutes} min`;
}

const PRACTICE_COUNTS: readonly PracticeCount[] = [5, 10, 15];
const DIFFICULTY_OPTIONS: ReadonlyArray<{ value: '' | ExamDifficulty; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'easy', label: 'Fácil' },
  { value: 'medium', label: 'Media' },
  { value: 'hard', label: 'Difícil' },
];

/**
 * Pantalla 5 de docs/PRODUCT.md: rendir el simulacro.
 *
 * Una pregunta por pantalla + mapa de 40 botones: en un examen largo hay que
 * poder saltar a la pregunta 12 desde la 38 sin scrollear, y ver de un vistazo
 * cuáles quedaron sin responder.
 */
export default function Simulation() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const status = useSimulationStore((state) => state.status);
  const examTitle = useSimulationStore((state) => state.examTitle);
  const durationSeconds = useSimulationStore((state) => state.durationSeconds);
  const isHydrated = useSimulationStore((state) => state.isHydrated);
  const questions = useSimulationStore((state) => state.questions);
  const answers = useSimulationStore((state) => state.answers);
  const startTime = useSimulationStore((state) => state.startTime);
  const timeRemaining = useSimulationStore((state) => state.timeRemaining);
  const startSimulation = useSimulationStore((state) => state.startSimulation);
  const answerQuestion = useSimulationStore((state) => state.answerQuestion);
  const finishSimulation = useSimulationStore((state) => state.finishSimulation);
  const tickTimer = useSimulationStore((state) => state.tickTimer);
  const setLastResult = useSimulationStore((state) => state.setLastResult);
  const resetSimulation = useSimulationStore((state) => state.resetSimulation);

  const initialMode: 'official' | 'practice' =
    searchParams.get('mode') === 'practice' ? 'practice' : 'official';

  const [bank, setBank] = useState<Question[]>([]);
  const [isBankLoading, setIsBankLoading] = useState(true);
  const [selectedMode, setSelectedMode] = useState<'official' | 'practice'>(initialMode);
  const [selectedSubject, setSelectedSubject] = useState<SubjectCode>('matematicas');
  const [selectedCount, setSelectedCount] = useState<PracticeCount>(10);
  const [selectedDifficulty, setSelectedDifficulty] = useState<'' | ExamDifficulty>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isConfirmingFinish, setIsConfirmingFinish] = useState(false);
  const [isSubmittingResult, setIsSubmittingResult] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [wasQueuedOffline, setWasQueuedOffline] = useState(false);
  const hasSubmittedRef = useRef(false);

  // El banco vive en IndexedDB, no en el store: se lee una vez al entrar.
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const stored = await db.questions.toArray();
      if (cancelled) return;

      setBank(stored);
      setIsBankLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Un tick por segundo mientras se rinde. `tickTimer` recalcula desde
  // `startTime`, así que un intervalo perdido no descuenta mal.
  useEffect(() => {
    if (status !== 'running') return;

    const id = window.setInterval(tickTimer, 1000);
    return () => window.clearInterval(id);
  }, [status, tickTimer]);

  const sendAttempt = useCallback(async () => {
    if (questions.length === 0) return;

    setIsSubmittingResult(true);
    setSubmitError(null);

    const payload = {
      answers,
      questionIds: questions.map((item) => item.id),
      startTime: startTime ?? Date.now(),
      endTime: Date.now(),
    };

    try {
      if (!navigator.onLine) {
        // No se resetea el store ni se navega todavía: si lo hiciéramos acá,
        // `status` volvería a 'idle' y esta misma pantalla mostraría de
        // nuevo el formulario de "Configurar examen" en vez del aviso de
        // guardado offline. El reset queda para cuando el alumno confirme
        // "Ir al Dashboard".
        await queuePendingAttempt(payload);
        await clearPersistedSimulation();
        setWasQueuedOffline(true);
        return;
      }

      const evaluation = await submitAttempt(payload);

      setLastResult({ evaluation, questions });
      await clearPersistedSimulation();
      resetSimulation();
      navigate('/results', { replace: true, state: { evaluation, questions } });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo calificar el simulacro.';
      console.error('[simulación] Error al enviar el intento:', error);
      setSubmitError(message);
    } finally {
      setIsSubmittingResult(false);
    }
  }, [answers, navigate, questions, resetSimulation, setLastResult, startTime]);

  useEffect(() => {
    if (status !== 'finished') {
      hasSubmittedRef.current = false;
      return;
    }
    if (!isHydrated || questions.length === 0 || hasSubmittedRef.current) return;

    hasSubmittedRef.current = true;
    void sendAttempt();
  }, [isHydrated, questions.length, sendAttempt, status]);

  const safeIndex = questions.length > 0 ? Math.min(currentIndex, questions.length - 1) : 0;
  const question = questions[safeIndex];
  const answeredCount = questions.filter((item) => answers[item.id] !== undefined).length;
  const unansweredCount = questions.length - answeredCount;
  const isLowTime = timeRemaining <= 5 * 60;
  const usedSeconds = Math.max(durationSeconds - timeRemaining, 0);
  const shortBank = bank.length > 0 && bank.length < OFFICIAL_EXAM_SIZE;

  const matchingPracticeCount = filterPracticeBank(bank, {
    subject: selectedSubject,
    difficulty: selectedDifficulty || undefined,
  }).length;
  const practiceDurationSeconds = selectedCount * PRACTICE_SECONDS_PER_QUESTION;

  const handleStartOfficial = () => {
    setLastResult(null);
    setSubmitError(null);
    hasSubmittedRef.current = false;
    if (!startSimulation(bank, { mode: 'official' })) return;

    setCurrentIndex(0);
    setIsConfirmingFinish(false);
  };

  const handleStartPractice = () => {
    setLastResult(null);
    setSubmitError(null);
    hasSubmittedRef.current = false;
    if (
      !startSimulation(bank, {
        mode: 'practice',
        subject: selectedSubject,
        count: selectedCount,
        difficulty: selectedDifficulty || undefined,
        durationSeconds: practiceDurationSeconds,
      })
    ) {
      return;
    }

    setCurrentIndex(0);
    setIsConfirmingFinish(false);
  };

  const handleRestart = async () => {
    await clearPersistedSimulation();
    resetSimulation();
    setCurrentIndex(0);
    setIsConfirmingFinish(false);
    setSubmitError(null);
    hasSubmittedRef.current = false;
  };

  // Antes de hidratar no se sabe si hay un simulacro guardado: mostrar la
  // pantalla de inicio acá haría parpadear "Iniciar" sobre un examen en curso.
  if (!isHydrated) {
    return (
      <div className="flex min-h-full items-center justify-center bg-background p-4">
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-5 py-4 text-sm font-semibold text-muted-foreground shadow-card"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          Restaurando simulacro…
        </p>
      </div>
    );
  }

  if (status === 'idle') {
    const selectedSubjectName = getSubjectNameByCode(selectedSubject);

    return (
      <div className="min-h-full bg-background">
        <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              Configurar examen
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Elegí el Simulacro Oficial o una práctica personalizada.
            </p>
          </header>

          <div
            className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted p-1"
            role="group"
            aria-label="Tipo de examen"
          >
            <button
              type="button"
              onClick={() => setSelectedMode('official')}
              aria-pressed={selectedMode === 'official'}
              className={cn(
                'h-10 whitespace-nowrap rounded-md border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                selectedMode === 'official'
                  ? 'border-border bg-card text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              Oficial
            </button>
            <button
              type="button"
              onClick={() => setSelectedMode('practice')}
              aria-pressed={selectedMode === 'practice'}
              className={cn(
                'h-10 whitespace-nowrap rounded-md border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                selectedMode === 'practice'
                  ? 'border-border bg-card text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              Personalizada
            </button>
          </div>

          {isBankLoading && (
            <p className="mt-6 text-sm text-muted-foreground">Leyendo el banco guardado…</p>
          )}

          {!isBankLoading && bank.length === 0 && (
            <Alert tone="danger" role="alert" className="mt-6">
              No hay preguntas en este dispositivo. Descargá el banco desde el inicio antes de
              empezar.
            </Alert>
          )}

          {selectedMode === 'official' ? (
            <div className="mt-6 space-y-5">
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                <li className="flex items-start gap-3 px-4 py-3.5">
                  <ListChecks
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {OFFICIAL_EXAM_SIZE} preguntas
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      10 por materia, ordenadas por bloques
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 px-4 py-3.5">
                  <BookOpen
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">4 materias</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Matemáticas, Física, Computación e Inglés
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3 px-4 py-3.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {OFFICIAL_EXAM_MINUTES} minutos
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Sin pausa, como en el examen oficial
                    </p>
                  </div>
                </li>
              </ul>

              {!isBankLoading && shortBank && (
                <Alert tone="warning">
                  El banco guardado tiene {bank.length} preguntas, así que el simulacro tendrá{' '}
                  {Math.min(bank.length, OFFICIAL_EXAM_SIZE)} y no {OFFICIAL_EXAM_SIZE}.
                </Alert>
              )}

              <Button
                type="button"
                size="lg"
                onClick={handleStartOfficial}
                disabled={isBankLoading || bank.length === 0}
              >
                Iniciar Simulacro Oficial
              </Button>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Materia
                </span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Materia">
                  {SUBJECT_CATALOG.map((subject) => {
                    const active = selectedSubject === subject.code;
                    return (
                      <button
                        key={subject.code}
                        type="button"
                        onClick={() => setSelectedSubject(subject.code)}
                        aria-pressed={active}
                        className={cn(
                          'flex h-11 items-center gap-2.5 rounded-lg border px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                          active
                            ? 'border-primary bg-primary-soft text-foreground'
                            : 'border-border bg-card text-foreground hover:bg-muted',
                        )}
                      >
                        <SubjectIcon
                          subjectCode={subject.code}
                          subjectName={subject.name}
                          className="h-7 w-7"
                          iconClassName="h-3.5 w-3.5"
                        />
                        <span className="min-w-0 truncate">{subject.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cantidad de preguntas
                </span>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="group"
                  aria-label="Cantidad de preguntas"
                >
                  {PRACTICE_COUNTS.map((count) => {
                    const active = selectedCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setSelectedCount(count)}
                        aria-pressed={active}
                        className={cn(
                          'h-10 whitespace-nowrap rounded-lg border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                          active
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-border bg-card text-foreground hover:bg-muted',
                        )}
                      >
                        {count} preg
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Tiempo estimado: {formatDurationText(practiceDurationSeconds)} (1.5 min por
                  pregunta)
                </p>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Dificultad <span className="font-normal normal-case">(opcional)</span>
                </span>
                <div className="grid grid-cols-4 gap-2" role="group" aria-label="Dificultad">
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const active = selectedDifficulty === opt.value;
                    return (
                      <button
                        key={opt.value || 'all'}
                        type="button"
                        onClick={() => setSelectedDifficulty(opt.value)}
                        aria-pressed={active}
                        className={cn(
                          'h-10 whitespace-nowrap rounded-lg border px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:text-sm',
                          active
                            ? 'border-primary bg-primary-soft text-primary'
                            : 'border-border bg-card text-foreground hover:bg-muted',
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!isBankLoading && bank.length > 0 && matchingPracticeCount === 0 && (
                <Alert tone="warning">
                  No hay preguntas de {selectedSubjectName} con esa dificultad en tu banco local.
                  Probá con "Todas".
                </Alert>
              )}

              {!isBankLoading &&
                matchingPracticeCount > 0 &&
                matchingPracticeCount < selectedCount && (
                  <Alert tone="info">
                    Hay {matchingPracticeCount} preguntas disponibles con ese filtro (en vez de{' '}
                    {selectedCount}).
                  </Alert>
                )}

              <Button
                type="button"
                size="lg"
                onClick={handleStartPractice}
                disabled={isBankLoading || matchingPracticeCount === 0}
              >
                Iniciar Práctica de {selectedSubjectName}
              </Button>
            </div>
          )}

          <p className="mt-8">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al inicio
            </Link>
          </p>
        </div>
      </div>
    );
  }

  if (status === 'finished') {
    const StatusIcon = wasQueuedOffline
      ? CloudOff
      : submitError
        ? CircleAlert
        : isSubmittingResult
          ? Loader2
          : CheckCircle2;

    return (
      <div className="flex min-h-full items-center justify-center bg-background px-4 py-10">
        <Card className="w-full max-w-md p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
            >
              <StatusIcon
                className={cn(
                  'h-[18px] w-[18px]',
                  isSubmittingResult && !wasQueuedOffline && 'animate-spin',
                )}
              />
            </span>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                Simulacro terminado
              </h1>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {wasQueuedOffline
                  ? 'Guardado para enviar cuando vuelva la conexión'
                  : isSubmittingResult
                    ? 'Calificando tu simulacro en el servidor…'
                    : submitError
                      ? 'No pudimos calificar tu intento'
                      : 'Preparando tus resultados…'}
              </p>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-border overflow-hidden rounded-lg border border-border text-sm">
            <div className="flex justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground">Respondidas</dt>
              <dd className="font-medium tabular-nums">
                {answeredCount} de {questions.length}
              </dd>
            </div>
            <div className="flex justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground">Sin responder</dt>
              <dd className="font-medium tabular-nums">{unansweredCount}</dd>
            </div>
            <div className="flex justify-between gap-3 px-3.5 py-2.5">
              <dt className="text-muted-foreground">Tiempo usado</dt>
              <dd className="font-medium tabular-nums">{formatTime(usedSeconds)}</dd>
            </div>
          </dl>

          <div className="mt-4 space-y-3">
            {wasQueuedOffline && (
              <Alert tone="warning" className="space-y-3">
                <p>
                  Sin conexión: tu intento se guardó en este dispositivo y se enviará
                  automáticamente cuando vuelva internet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetSimulation();
                    navigate('/dashboard');
                  }}
                  className="h-10 w-full rounded-lg bg-warning px-4 text-sm font-medium text-warning-foreground transition-[filter] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  Ir al inicio
                </button>
              </Alert>
            )}

            {submitError && (
              <Alert tone="danger" role="alert">
                {submitError}
              </Alert>
            )}

            {submitError && (
              <Button
                type="button"
                onClick={() => void sendAttempt()}
                disabled={isSubmittingResult}
              >
                {isSubmittingResult ? 'Enviando…' : 'Reintentar calificación'}
              </Button>
            )}

            {!wasQueuedOffline && (
              <button
                type="button"
                onClick={() => void handleRestart()}
                disabled={isSubmittingResult}
                className={buttonStyles({ variant: 'outline' })}
              >
                Descartar y volver a empezar
              </button>
            )}
          </div>

          {!wasQueuedOffline && (
            <p className="mt-5">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Volver al inicio
              </Link>
            </p>
          )}
        </Card>
      </div>
    );
  }

  if (!question) return null;

  return (
    <div className="min-h-full bg-background pb-12">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-muted-foreground">{examTitle}</p>
            <p
              role="timer"
              aria-live="off"
              className={cn(
                'font-display text-3xl font-extrabold leading-none tabular-nums',
                isLowTime ? 'text-danger' : 'text-foreground',
              )}
            >
              {formatTime(timeRemaining)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Respondidas {answeredCount} de {questions.length}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsConfirmingFinish(true)}
            className="min-h-11 shrink-0 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
          >
            Finalizar
          </button>
        </div>

        <div className="h-1.5 bg-muted">
          <div
            className="h-full rounded-r-full bg-signal transition-all"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-bold text-foreground">
              Pregunta {safeIndex + 1}
              <span className="font-sans font-medium text-muted-foreground">
                {' '}de {questions.length}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <SubjectChip
                subjectCode={inferSubjectCode(question)}
                subjectName={getSubjectLabel(question)}
              />
              {question.topic && <Badge tone="neutral">{question.topic}</Badge>}
            </div>
          </div>

          <MarkdownRenderer
            content={question.statementMd}
            className="text-base text-foreground sm:text-[1.05rem]"
          />

          {question.imageUrl && (
            <img
              src={question.imageUrl}
              alt=""
              className="mt-4 max-h-64 w-auto rounded-2xl border border-border"
            />
          )}

          <fieldset className="mt-5 space-y-2.5">
            <legend className="sr-only">Opciones de respuesta</legend>

            {question.options.map((option) => {
              const isChecked = answers[question.id] === option.key;

              return (
                <label
                  key={option.key}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border-2 p-3.5 transition-colors duration-150 focus-within:ring-4 focus-within:ring-ring/30',
                    isChecked
                      ? 'border-primary bg-primary-soft'
                      : 'border-border bg-card hover:border-secondary hover:bg-muted/50',
                  )}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option.key}
                    checked={isChecked}
                    onChange={() => answerQuestion(question.id, option.key)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold',
                      isChecked
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground',
                    )}
                  >
                    {option.key}
                  </span>
                  <span className="min-w-0 flex-1 break-words text-base leading-relaxed text-foreground sm:text-[0.95rem]">
                    <MarkdownRenderer content={option.text} variant="inline" />
                  </span>
                </label>
              );
            })}
          </fieldset>
        </Card>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setCurrentIndex(Math.max(safeIndex - 1, 0))}
            disabled={safeIndex === 0}
            className="min-h-12 flex-1 rounded-2xl border-2 border-border bg-card px-4 text-sm font-bold text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => setCurrentIndex(Math.min(safeIndex + 1, questions.length - 1))}
            disabled={safeIndex === questions.length - 1}
            className="min-h-12 flex-1 rounded-2xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>

        <nav
          aria-label="Mapa de preguntas"
          className="space-y-3 rounded-3xl border border-border bg-card p-4 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-foreground">Mapa de preguntas</h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-primary" />
                Respondida
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-sm border-2 border-signal bg-card"
                />
                Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-sm border border-border bg-background"
                />
                Pendiente
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 md:grid-cols-10">
            {questions.map((item, index) => {
              const isAnswered = answers[item.id] !== undefined;
              const isCurrent = index === safeIndex;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Ir a la pregunta ${index + 1}${isAnswered ? ' (respondida)' : ''}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={cn(
                    'h-11 rounded-xl border-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40',
                    isAnswered
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted',
                    isCurrent && 'ring-2 ring-signal ring-offset-2 ring-offset-card',
                  )}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </nav>
      </main>

      {isConfirmingFinish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-simulation-title"
            className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-pop"
          >
            <h2
              id="finish-simulation-title"
              className="font-display text-xl font-bold text-foreground"
            >
              ¿Finalizar el simulacro?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {unansweredCount === 0
                ? 'Respondiste todas las preguntas.'
                : `Te quedan ${unansweredCount} preguntas sin responder.`}{' '}
              No se puede pausar ni volver atrás.
            </p>

            <div className="mt-5 space-y-2">
              <Button
                type="button"
                onClick={() => {
                  setIsConfirmingFinish(false);
                  finishSimulation();
                }}
              >
                Sí, finalizar
              </Button>
              <button
                type="button"
                onClick={() => setIsConfirmingFinish(false)}
                className={buttonStyles({ variant: 'outline' })}
              >
                Seguir rindiendo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
