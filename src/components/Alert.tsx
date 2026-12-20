import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

export type AlertTone = 'danger' | 'warning' | 'info' | 'success';

const TONE_CLASSES: Record<AlertTone, string> = {
  danger: 'border-danger/25 bg-danger-soft text-danger-strong',
  warning: 'border-warning/40 bg-warning-soft text-warning-strong',
  info: 'border-border bg-muted text-foreground',
  success: 'border-success/25 bg-success-soft text-success-strong',
};

type AlertProps = HTMLAttributes<HTMLDivElement> & {
  tone?: AlertTone;
};

/** Aviso en línea para errores, advertencias y notas del sistema. */
export function Alert({ tone = 'danger', className, ...props }: AlertProps) {
  return (
    <div
      className={cn('rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed', TONE_CLASSES[tone], className)}
      {...props}
    />
  );
}
