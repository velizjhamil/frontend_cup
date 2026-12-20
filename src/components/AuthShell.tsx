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
};

function HeroFact({ icon: Icon, label }: { icon: typeof ListChecks; label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-bold text-white backdrop-blur-sm">
      <Icon className="h-4 w-4 text-brand-300" aria-hidden="true" />
      {label}
    </div>
  );
}

/** Estructura visual compartida por Landing y Login: héroe de marca + contenido. */
export function AuthShell({ title, subtitle, children, highlights, showSubjects }: AuthShellProps) {
  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:p-6">
        <section className="study-hero relative flex flex-col justify-center overflow-hidden rounded-b-[2.25rem] px-6 pb-9 pt-8 sm:px-10 lg:rounded-[2.25rem] lg:px-12 lg:py-14">
          <div aria-hidden="true" className="study-dots pointer-events-none absolute inset-0 opacity-60" />
          <div
            aria-hidden="true"
            className="study-ring pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-brand-500/25 blur-2xl"
          />

          <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
            <ThemeToggle tone="onDark" />
          </div>

          <div className="relative">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-2xl pr-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-300 text-brand-900">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-display text-base font-bold text-white">Simulacro CUP</span>
                <span className="text-xs font-semibold text-brand-100">FICCT UAGRM</span>
              </span>
            </Link>

            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed text-brand-100 sm:text-lg">
              {subtitle}
            </p>

            {showSubjects && (
              <>
                <div className="mt-7 grid max-w-md grid-cols-2 gap-2.5">
                  {SUBJECT_CATALOG.map((subject) => {
                    const theme = subjectTheme(subject.code, subject.name);
                    const Icon = theme.icon;
                    return (
                      <div
                        key={subject.code}
                        className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3 py-2.5 backdrop-blur-sm"
                      >
                        <span
                          className={cn(
                            'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                            theme.soft,
                            theme.strong,
                          )}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-bold text-white">{subject.name}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <HeroFact icon={ListChecks} label={OFFICIAL_EXAM_SIZE + ' preguntas'} />
                  <HeroFact icon={Timer} label={OFFICIAL_EXAM_MINUTES + ' minutos'} />
                </div>
              </>
            )}

            {highlights && highlights.length > 0 && (
              <ul className="mt-8 hidden space-y-3 md:block">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-brand-100 sm:text-base">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <main className="flex items-center justify-center px-4 py-8 sm:px-6 lg:px-6">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
