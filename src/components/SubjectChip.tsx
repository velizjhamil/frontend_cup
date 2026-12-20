import { cn } from '../lib/cn';
import { subjectTheme } from '../lib/subjectTheme';

type SubjectChipProps = {
  subjectCode?: string | null;
  subjectName?: string | null;
  className?: string;
};

/** Chip de materia con icono y color propios (solo presentación). */
export function SubjectChip({ subjectCode, subjectName, className }: SubjectChipProps) {
  const theme = subjectTheme(subjectCode, subjectName);
  const Icon = theme.icon;
  const label = subjectName ?? subjectCode ?? 'General';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium leading-none',
        theme.soft,
        theme.strong,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

type SubjectIconProps = {
  subjectCode?: string | null;
  subjectName?: string | null;
  className?: string;
  iconClassName?: string;
};

/** Icono de materia dentro de una ficha suave del mismo color. */
export function SubjectIcon({ subjectCode, subjectName, className, iconClassName }: SubjectIconProps) {
  const theme = subjectTheme(subjectCode, subjectName);
  const Icon = theme.icon;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg',
        theme.soft,
        theme.strong,
        className ?? 'h-10 w-10',
      )}
      aria-hidden="true"
    >
      <Icon className={cn('h-5 w-5', iconClassName)} />
    </span>
  );
}
