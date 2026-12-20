import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, RotateCcw, X } from 'lucide-react';
import { fetchQuestions } from '../api/client';
import { AiTutorChat } from './AiTutorChat';
import { Alert } from './Alert';
import { Badge, type BadgeTone } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ProgressRing } from './ProgressRing';
import { SubjectChip, SubjectIcon } from './SubjectChip';
import { subjectTheme } from '../lib/subjectTheme';
import { db } from '../lib/db';
import { buttonStyles } from '../lib/buttonStyles';
import { cn } from '../lib/cn';
import type { ExamQuestion } from '../lib/examGenerator';
import { useSimulationStore } from '../store/useSimulationStore';
import type { AttemptResultData, QuestionCorrectionItem } from '../types/attempt';

function getDurationLabel(startIso: string, endIso: string): string {
  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return '—';

  const totalSeconds = Math.max(Math.floor((endMs - startMs) / 1000), 0);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function buildFallbackExamQuestion(item: QuestionCorrectionItem): ExamQuestion {
  return {
    id: item.questionId,
    facultyId: 'ficct',
    subjectId: item.subjectId,
    topic: item.topic,
    statementMd: item.statementMd,
    imageUrl: item.imageUrl,
    options: item.options.map((opt) => ({ key: opt.key, text: opt.text })),
    difficulty: item.difficulty,
  };
}

function findOptionText(question: ExamQuestion, key: string | null): string | null {
  if (!key) return null;
  const normalized = key.trim().toUpperCase();
  const match = question.options.find((opt) => opt.key.trim().toUpperCase() === normalized);
  return match?.text ?? null;
}

type AnswerTone = 'neutral' | 'correct' | 'wrong' | 'empty';

const ANSWER_TONE_CLASSES: Record<AnswerTone, string> = {
  correct: 'border-success/30 bg-success-soft text-success-strong',
  wrong: 'border-danger/30 bg-danger-soft text-danger-strong',
  empty: 'border-warning/40 bg-warning-soft text-warning-strong',
  neutral: 'border-border bg-muted text-foreground',
};

const ANSWER_TONE_ICONS: Record<AnswerTone, typeof Check> = {
  correct: Check,
  wrong: X,
  empty: Minus,
  neutral: Minus,
};

function AnswerRow({
  label,
  optionKey,
  optionText,
  tone,
}: {
  label: string;
  optionKey: string | null;
  optionText: string | null;
  tone: AnswerTone;
}) {
  const ToneIcon = ANSWER_TONE_ICONS[tone];

  return (
    <div className={cn('rounded-2xl border px-3.5 py-3 text-sm', ANSWER_TONE_CLASSES[tone])}>
      <span className="mb-1 flex items-center gap-1.5 text-xs font-bold opacity-80">
        <ToneIcon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </span>
      {optionKey ? (
        <div className="flex items-start gap-2">
          <strong className="shrink-0 font-display">{optionKey})</strong>
          {optionText ? (
            <MarkdownRenderer content={optionText} variant="inline" />
          ) : (
            <span>Opción {optionKey}</span>
          )}
        </div>
      ) : (
        <span className="italic opacity-90">Sin responder</span>
      )}
    </div>
  );
}

function ReviewCard({
  item,
  index,
  question,
}: {
  item: QuestionCorrectionItem;
  index: number;
  question: ExamQuestion;
}) {
  const userOptionText = findOptionText(question, item.selectedKey);
  const correctOptionText = findOptionText(question, item.correctKey);

  const badge: { text: string; tone: BadgeTone; icon: typeof Check } = item.isCorrect
    ? { text: 'Correcta', tone: 'success', icon: Check }
    : item.selectedKey === null
      ? { text: 'Sin responder', tone: 'warning', icon: Minus }
      : { text: 'Incorrecta', tone: 'danger', icon: X };
  const BadgeIcon = badge.icon;

  return (
    <Card className="space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-bold text-foreground">
            Pregunta {index + 1}
          </span>
          <SubjectChip subjectCode={item.subjectCode} subjectName={item.subjectName} />
          {question.topic && <Badge tone="neutral">{question.topic}</Badge>}
        </div>

        <Badge tone={badge.tone}>
          <BadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {badge.text}
        </Badge>
      </div>

      <MarkdownRenderer content={question.statementMd} className="text-foreground" />

      <div className="grid gap-2.5 sm:grid-cols-2">
        <AnswerRow
          label="Tu respuesta"
          optionKey={item.selectedKey}
          optionText={userOptionText}
          tone={item.isCorrect ? 'correct' : item.selectedKey === null ? 'empty' : 'wrong'}
        />
        <AnswerRow
          label="Respuesta correcta"
          optionKey={item.correctKey}
          optionText={correctOptionText}
          tone="correct"
        />
      </div>

      {(item.explanationMd || item.procedureMd) && (
        <div className="space-y-4 rounded-2xl border border-border bg-muted/50 p-4 text-sm text-foreground">
          {item.explanationMd && (
            <div>
              <p className="mb-1 text-xs font-bold text-muted-foreground">Explicación</p>
              <MarkdownRenderer content={item.explanationMd} />
            </div>
          )}

          {item.procedureMd && (
            <div>
              <p className="mb-1 text-xs font-bold text-muted-foreground">
                Procedimiento paso a paso
              </p>
              <MarkdownRenderer content={item.procedureMd} />
            </div>
          )}
        </div>
      )}

      <AiTutorChat
        questionId={item.questionId}
        selectedKey={item.selectedKey}
        isCorrect={item.isCorrect}
      />
    </Card>
  );
}

type AttemptReviewViewProps = {
  evaluation: AttemptResultData;
  questions?: readonly ExamQuestion[];
  headerSubtitle?: string;
  secondaryAction?: ReactNode;
};

/**
 * Vista compartida entre `/results` (resultado inmediato) y `/history/:id`
 * (detalle histórico): cabecera de nota, desglose por materia, repaso de
 * errores (`retry`) y tarjetas pregunta por pregunta.
 */
export function AttemptReviewView({
  evaluation,
  questions = [],
  headerSubtitle = 'Resultado oficial del simulacro',
  secondaryAction,
}: AttemptReviewViewProps) {
  const navigate = useNavigate();
  const startSimulation = useSimulationStore((state) => state.startSimulation);
  const [isStartingRetry, setIsStartingRetry] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const fallbackQuestions = evaluation.results.map(buildFallbackExamQuestion);
  const questionMap = new Map<string, ExamQuestion>();
  for (const fallback of fallbackQuestions) {
    questionMap.set(fallback.id, fallback);
  }
  for (const item of questions) {
    questionMap.set(item.id, item);
  }

  const failedQuestionIds = evaluation.results
    .filter((item) => !item.isCorrect || item.selectedKey === null)
    .map((item) => item.questionId);
  const isApproved = evaluation.score >= 20 || evaluation.percentage >= 50;
  const durationLabel = getDurationLabel(evaluation.startTime, evaluation.endTime);

  const handleRetryErrors = async () => {
    if (failedQuestionIds.length === 0 || isStartingRetry) {
      return;
    }

    setIsStartingRetry(true);
    setRetryError(null);

    try {
      const localBank = await db.questions.toArray();
      const sourceBank =
        localBank.length > 0
          ? [...localBank, ...questions, ...fallbackQuestions]
          : questions.length > 0
            ? [...questions, ...fallbackQuestions]
            : await fetchQuestions({ faculty: 'ficct' }).catch(() => fallbackQuestions);

      const started = startSimulation(
        sourceBank.length > 0 ? sourceBank : fallbackQuestions,
        {
          mode: 'retry',
          failedQuestionIds,
        },
      );

      if (!started) {
        setRetryError('No se encontraron preguntas disponibles para repasar.');
        return;
      }

      navigate('/simulation');
    } catch {
      setRetryError('No se pudo preparar el repaso de errores.');
    } finally {
      setIsStartingRetry(false);
    }
  };

  return (
    <div className="min-h-full bg-background pb-12">
      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-6 sm:px-6">
        <Card className="overflow-hidden">
          <div className="study-hero relative overflow-hidden px-5 py-7 sm:px-8">
            <div
              aria-hidden="true"
              className="study-dots pointer-events-none absolute inset-0 opacity-50"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-white/5"
            />

            <div className="relative">
              <p className="text-center text-xs font-semibold text-brand-100 sm:text-left">
                {headerSubtitle}
              </p>

              <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-8">
                <ProgressRing
                  value={evaluation.percentage}
                  size={148}
                  strokeWidth={12}
                  trackClassName="stroke-white/15"
                  indicatorClassName={isApproved ? 'stroke-emerald-300' : 'stroke-amber-300'}
                  ariaLabel={evaluation.percentage + '% de aciertos'}
                >
                  <span className="font-display text-4xl font-extrabold tabular-nums text-white">
                    {evaluation.percentage}
                    <span className="text-lg">%</span>
                  </span>
                  <span className="text-[11px] font-semibold text-brand-100">aciertos</span>
                </ProgressRing>

                <div className="text-center sm:text-left">
                  <span
                    className={cn(
                      'inline-flex rounded-full px-3 py-1 text-xs font-extrabold',
                      isApproved
                        ? 'bg-emerald-300 text-emerald-950'
                        : 'bg-amber-300 text-amber-950',
                    )}
                  >
                    {isApproved ? 'Aprobado' : 'A seguir'}
                  </span>
                  <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                    {isApproved ? '¡Aprobaste!' : 'Seguí practicando'}
                  </h1>
                  <p className="mt-2 text-sm text-brand-100">
                    Nota{' '}
                    <strong className="font-display text-2xl font-extrabold tabular-nums text-white">
                      {evaluation.score} / {evaluation.totalQuestions}
                    </strong>
                  </p>
                  <p className="text-sm text-brand-100/90">
                    {evaluation.percentage}% de aciertos
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <dl className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl border border-border bg-muted/50 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">Respondidas</dt>
                <dd className="mt-0.5 font-display text-lg font-extrabold text-foreground">
                  {evaluation.answeredCount}
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-muted/50 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">Sin responder</dt>
                <dd className="mt-0.5 font-display text-lg font-extrabold text-foreground">
                  {evaluation.unansweredCount}
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-muted/50 p-3">
                <dt className="text-xs font-semibold text-muted-foreground">Tiempo</dt>
                <dd className="mt-0.5 font-display text-lg font-extrabold text-foreground tabular-nums">
                  {durationLabel}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <h2 className="font-display text-base font-bold text-foreground">
                Desglose por materia
              </h2>
              <div className="space-y-3">
                {evaluation.bySubject.map((subject) => {
                  const theme = subjectTheme(subject.subjectCode, subject.subjectName);

                  return (
                    <div key={subject.subjectId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-semibold text-foreground">
                          <SubjectIcon
                            subjectCode={subject.subjectCode}
                            subjectName={subject.subjectName}
                            className="h-7 w-7"
                            iconClassName="h-4 w-4"
                          />
                          <span className="truncate">{subject.subjectName}</span>
                        </span>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          <strong className="font-bold text-foreground">{subject.correct}</strong>
                          /{subject.total} ({subject.percentage}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn('h-full rounded-full transition-all', theme.base)}
                          style={{ width: `${Math.min(subject.percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {failedQuestionIds.length > 0 && (
              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  variant="warning"
                  onClick={() => void handleRetryErrors()}
                  disabled={isStartingRetry}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {isStartingRetry
                    ? 'Preparando repaso...'
                    : `Repasar mis errores (${failedQuestionIds.length} ${failedQuestionIds.length === 1 ? 'pregunta' : 'preguntas'})`}
                </Button>
                {retryError && (
                  <Alert tone="danger" role="alert" className="text-center">
                    {retryError}
                  </Alert>
                )}
              </div>
            )}

            <div className="grid gap-2 pt-1 sm:grid-cols-2">
              <Button type="button" onClick={() => navigate('/simulation')}>
                Nuevo simulacro
              </Button>
              {secondaryAction ?? (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className={buttonStyles({ variant: 'outline' })}
                >
                  Volver al dashboard
                </button>
              )}
            </div>
          </div>
        </Card>

        <section className="space-y-4">
          <h2 className="px-1 font-display text-lg font-bold text-foreground">
            Revisión de respuestas ({evaluation.results.length})
          </h2>

          {evaluation.results.map((item, index) => (
            <ReviewCard
              key={item.questionId}
              item={item}
              index={index}
              question={questionMap.get(item.questionId) ?? buildFallbackExamQuestion(item)}
            />
          ))}
        </section>
      </div>
    </div>
  );
}
