import { Atom, BookOpen, Calculator, Cpu, Languages, type LucideIcon } from 'lucide-react';

export type SubjectTheme = {
  soft: string;
  strong: string;
  base: string;
  border: string;
  icon: LucideIcon;
};

const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  matematicas: {
    soft: 'bg-subject-math-soft',
    strong: 'text-subject-math-strong',
    base: 'bg-subject-math',
    border: 'border-subject-math',
    icon: Calculator,
  },
  fisica: {
    soft: 'bg-subject-physics-soft',
    strong: 'text-subject-physics-strong',
    base: 'bg-subject-physics',
    border: 'border-subject-physics',
    icon: Atom,
  },
  computacion: {
    soft: 'bg-subject-computing-soft',
    strong: 'text-subject-computing-strong',
    base: 'bg-subject-computing',
    border: 'border-subject-computing',
    icon: Cpu,
  },
  ingles: {
    soft: 'bg-subject-english-soft',
    strong: 'text-subject-english-strong',
    base: 'bg-subject-english',
    border: 'border-subject-english',
    icon: Languages,
  },
};

const FALLBACK_THEME: SubjectTheme = {
  soft: 'bg-primary-soft',
  strong: 'text-primary',
  base: 'bg-primary',
  border: 'border-primary',
  icon: BookOpen,
};

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Acepta código (`matematicas`), nombre (`Matemáticas`) o variantes con acento. */
export function resolveSubjectKey(code?: string | null, name?: string | null): string | null {
  for (const candidate of [code, name]) {
    if (!candidate) continue;
    const normalized = normalizeText(candidate);
    if (normalized in SUBJECT_THEMES) return normalized;
    if (normalized.includes('matem')) return 'matematicas';
    if (normalized.includes('fisic')) return 'fisica';
    if (normalized.includes('comput') || normalized.includes('inform')) return 'computacion';
    if (normalized.includes('ingles') || normalized.includes('english')) return 'ingles';
  }
  return null;
}

export function subjectTheme(code?: string | null, name?: string | null): SubjectTheme {
  const key = resolveSubjectKey(code, name);
  return key ? SUBJECT_THEMES[key] : FALLBACK_THEME;
}
