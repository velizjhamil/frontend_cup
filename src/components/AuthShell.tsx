import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, GraduationCap, ListChecks, Timer } from 'lucide-react';
import {
  OFFICIAL_EXAM_MINUTES,
  OFFICIAL_EXAM_SIZE,
  SUBJECT_CATALOG,
} from '../lib/examGenerator';
import { cn } from '../lib/cn';
import { subjectTheme } from '../lib/subjectTheme';
import { ThemeToggle } from './ThemeToggle';

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Beneficios en lista (Login, visible desde md). */
  highlights?: readonly string[];
  /** Muestra las 4 materias con su color e icono (Landing). */
  showSubjects?: boolean;
  /** Vista reducida: solo marca y textos, sin materias ni beneficios. */
  compact?: boolean;
};

/** Estructura visual compartida por Landing y Login: presentación plana + formulario. */
export function AuthShell({
  title,
  subtitle,
  children,
  highlights,
  showSubjects,
  compact = false,
}: AuthShellProps) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="flex flex-col px-5 pb-8 pt-5 sm:px-8 lg:border-r lg:border-border lg:px-12 lg:py-12">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold tracking-tight text-foreground">
                  Simulacro CUP
                </span>
                <span className="text-xs font-medium text-muted-foreground">FICCT UAGRM</span>
              </span>
            </Link>
            <ThemeToggle tone="surface" />
          </div>

          <div className="flex flex-1 flex-col justify-center py-8 lg:py-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Examen de admisión
            </p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
              {subtitle}
            </p>

            {showSubjects && !compact && (
              <>
                <ul className="mt-7 grid max-w-md grid-cols-2 gap-x-6 gap-y-2.5">
                  {SUBJECT_CATALOG.map((subject) => {
                    const theme = subjectTheme(subject.code, subject.name);
                    const Icon = theme.icon;
                    return (
                      <li key={subject.code} className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                            theme.soft,
                            theme.strong,
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium text-foreground">{subject.name}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                    {OFFICIAL_EXAM_SIZE} preguntas
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Timer className="h-4 w-4" aria-hidden="true" />
                    {OFFICIAL_EXAM_MINUTES} minutos
                  </span>
                </div>
              </>
            )}

            {highlights && highlights.length > 0 && !compact && (
              <ul className="mt-7 hidden space-y-2.5 md:block">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <main className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
