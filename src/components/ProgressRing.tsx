import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';

type ProgressRingProps = {
  /** Porcentaje 0-100; `null` deja el aro vacío (sin datos). */
  value: number | null;
  size?: number;
  strokeWidth?: number;
  className?: string;
  trackClassName?: string;
  indicatorClassName?: string;
  ariaLabel?: string;
  children?: ReactNode;
};

/** Elemento de identidad: un aro que resume el progreso o la nota. */
export function ProgressRing({
  value,
  size = 168,
  strokeWidth = 12,
  className,
  trackClassName,
  indicatorClassName,
  ariaLabel,
  children,
}: ProgressRingProps) {
  const clamped = value === null ? 0 : Math.min(Math.max(value, 0), 100);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setDisplayValue(clamped));
    return () => window.cancelAnimationFrame(frame);
  }, [clamped]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - displayValue / 100);

  const dimensions = {
    width: size,
    height: size,
  };

  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={dimensions}
      role="img"
      aria-label={ariaLabel ?? Math.round(clamped) + '% de progreso'}
    >
      <svg
        width={size}
        height={size}
        viewBox={'0 0 ' + size + ' ' + size}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className={trackClassName ?? 'stroke-muted'}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={cn(
            'transition-[stroke-dashoffset] duration-700 ease-out',
            indicatorClassName ?? 'stroke-signal',
          )}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {children}
        </div>
      )}
    </div>
  );
}
