import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Card } from './Card';
import { cn } from '../lib/cn';

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/** Estado vacío centrado: icono, explicación y una acción clara. */
export function EmptyState({ icon: Icon, title, description, action, footer, className }: EmptyStateProps) {
  return (
    <Card className={cn('mx-auto w-full max-w-md p-6 text-center sm:p-8', className)}>
      {Icon && (
        <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
      )}
      <h1 className="font-display text-xl font-bold tracking-tight text-foreground">{title}</h1>
      {description && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5 space-y-3">{action}</div>}
      {footer && <div className="mt-4">{footer}</div>}
    </Card>
  );
}
