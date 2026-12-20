import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

/** Superficie plana: borde de 1px, radio moderado y sin sombra. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-xl border border-border bg-card text-card-foreground', className)}
      {...props}
    />
  );
}
