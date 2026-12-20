import { cn } from './cn';

export type ButtonVariant =
  | 'primary'
  | 'outline'
  | 'soft'
  | 'ghost'
  | 'warning'
  | 'danger'
  | 'inverse';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE_CLASSES =
  'inline-flex w-full items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50';

const FOCUS_RING = 'focus-visible:ring-ring/50';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-hover ' + FOCUS_RING,
  outline: 'border border-border bg-card text-foreground hover:bg-muted ' + FOCUS_RING,
  soft: 'bg-muted text-foreground hover:bg-secondary/60 ' + FOCUS_RING,
  ghost: 'text-foreground hover:bg-muted ' + FOCUS_RING,
  warning: 'bg-warning text-warning-foreground hover:brightness-95 ' + FOCUS_RING,
  danger: 'bg-danger text-danger-foreground hover:brightness-95 ' + FOCUS_RING,
  inverse: 'bg-white text-brand-900 hover:bg-brand-100 focus-visible:ring-white/50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-xs',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-5 text-sm',
};

type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

/** Clases de botón reutilizables también en `<Link>` y `<a>`. */
export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: ButtonStyleOptions = {}): string {
  return cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}
