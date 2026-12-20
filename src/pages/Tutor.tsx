import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AiTutorChat } from '../components/AiTutorChat';
import { Card } from '../components/Card';
import { SubjectIcon } from '../components/SubjectChip';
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
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              Tutor IA por materia
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Elegí una materia y hacele consultas conceptuales al tutor IA, sin necesidad de estar
              viendo una pregunta puntual.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>
        </header>

        <section className="mt-7 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Elegí una materia
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {SUBJECTS.map((subject) => {
              const isSelected = selected?.code === subject.code;
              return (
                <button
                  key={subject.code}
                  type="button"
                  onClick={() => setSelected(subject)}
                  aria-pressed={isSelected}
                  className={cn(
                    'flex h-11 items-center gap-2.5 rounded-lg border px-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                    isSelected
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
        </section>

        {selected && (
          <Card className="mt-6 p-4 sm:p-5">
            <AiTutorChat key={selected.code} mode="subject" subjectName={selected.name} />
          </Card>
        )}
      </div>
    </div>
  );
}
