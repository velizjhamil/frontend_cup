import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AiTutorChat } from '../components/AiTutorChat';
import { Card } from '../components/Card';
import { SubjectIcon } from '../components/SubjectChip';
import { subjectTheme } from '../lib/subjectTheme';
import { cn } from '../lib/cn';

const SUBJECTS = [
  { code: 'ingles', name: 'Inglés' },
  { code: 'computacion', name: 'Computación' },
  { code: 'matematicas', name: 'Matemáticas' },
  { code: 'fisica', name: 'Física' },
] as const;

type Subject = (typeof SUBJECTS)[number];

/**
 * Chat general por materia: el alumno elige una de las 4 materias del CUP y
 * consulta dudas conceptuales sin estar viendo una pregunta puntual. Reutiliza
 * `AiTutorChat` en modo `subject`, que envía `questionId: undefined` al backend.
 */
export default function Tutor() {
  const [selected, setSelected] = useState<Subject | null>(null);

  return (
    <div className="min-h-full bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Tutor IA por materia
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Elegí una materia y hacele consultas conceptuales al tutor IA, sin necesidad de estar
              viendo una pregunta puntual.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-sm font-bold text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver
          </Link>
        </header>

        <Card className="space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-foreground">Elegí una materia</h2>

          <div className="grid grid-cols-2 gap-2.5">
            {SUBJECTS.map((subject) => {
              const isSelected = selected?.code === subject.code;
              const theme = subjectTheme(subject.code, subject.name);
              return (
                <button
                  key={subject.code}
                  type="button"
                  onClick={() => setSelected(subject)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex min-h-14 items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40',
                    isSelected
                      ? cn('bg-card shadow-sm', theme.border, theme.strong)
                      : 'border-border bg-background text-foreground hover:bg-muted',
                  )}
                >
                  <SubjectIcon
                    subjectCode={subject.code}
                    subjectName={subject.name}
                    className="h-9 w-9"
                  />
                  <span className="min-w-0 truncate">{subject.name}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {selected && (
          <Card className="p-4 sm:p-6">
            <AiTutorChat key={selected.code} mode="subject" subjectName={selected.name} />
          </Card>
        )}
      </div>
    </div>
  );
}
