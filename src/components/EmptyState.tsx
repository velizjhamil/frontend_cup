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

/** Estado vacío sobrio: icono sutil, explicación y una acción clara. */
export function EmptyState({ icon: Icon, title, description, action, footer, className }: EmptyStateProps) {
  return (
    <Card className={cn('mx-auto w-full max-w-md p-6 sm:p-7', className)}>
      {Icon && <Icon className="mb-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />}
      <h1 className="text-lg font-semibold tracking-tight text-foreground">{title}</h1>
      {description && (
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5 space-y-3">{action}</div>}
      {footer && <div className="mt-4">{footer}</div>}
    </Card>
  );
}
