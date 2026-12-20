import { useSyncExternalStore } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getThemeSnapshot, subscribeTheme, type Theme } from '../lib/theme';
import type { AttemptHistoryItem } from '../types/attempt';

// Hex on purpose: Recharts writes these as SVG presentation attributes, where
// `var(--primary)` is not reliably resolved. Keep in sync with index.css tokens.
const CHART_PALETTES = {
  light: {
    line: '#0E2F76',
    area: '#2F6BFF',
    grid: '#D3E0F7',
    axis: '#4C5D80',
    dotStroke: '#FFFFFF',
  },
  dark: {
    line: '#8FAEFF',
    area: '#2F6BFF',
    grid: '#263760',
    axis: '#A8B7D9',
    dotStroke: '#0B1328',
  },
} as const;

type TooltipPayloadEntry = { value?: number | string };

type ChartTooltipProps = {
  active?: boolean;
  label?: string | number;
  payload?: readonly TooltipPayloadEntry[];
};

/** Tooltip compacto: fecha arriba, porcentaje destacado, sin bordes extra. */
function ChartTooltip({ active, label, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-2xl border border-border bg-card px-3 py-2 text-xs text-foreground shadow-card">
      <p className="text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
        {payload[0]?.value}% aciertos
      </p>
    </div>
  );
}

type AttemptHistoryChartProps = {
  data: AttemptHistoryItem[];
};

type ChartPoint = {
  id: string;
  label: string;
  percentage: number;
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit' });
}

/**
 * Evolución del porcentaje de aciertos a lo largo del tiempo. `data` llega
 * ordenado por `createdAt` descendente (igual que `getAttemptsHistory`), así
 * que acá se ordena una copia ascendente para que el gráfico vaya de
 * izquierda (más viejo) a derecha (más nuevo).
 */
export function AttemptHistoryChart({ data }: AttemptHistoryChartProps) {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, getThemeSnapshot, () => 'light');
  const colors = CHART_PALETTES[theme];

  if (data.length === 0) {
    return (
      <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
        Todavía no tenés simulacros registrados para graficar tu progreso.
      </p>
    );
  }

  const points: ChartPoint[] = [...data]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((item) => ({
      id: item.id,
      label: formatShortDate(item.createdAt),
      percentage: item.percentage,
    }));

  return (
    <div className="h-60 w-full md:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 12, right: 8, bottom: 4, left: -12 }}>
          <defs>
            <linearGradient id="attempt-progress-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors.area} stopOpacity={0.35} />
              <stop offset="100%" stopColor={colors.area} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={colors.grid} strokeDasharray="4 6" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            minTickGap={16}
            tick={{ fontSize: 11, fill: colors.axis }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) => `${value}%`}
            tick={{ fontSize: 11, fill: colors.axis }}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: colors.axis, strokeOpacity: 0.35, strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="percentage"
            stroke={colors.line}
            strokeWidth={2.5}
            fill="url(#attempt-progress-fill)"
            dot={
              points.length <= 12
                ? { r: 3, fill: colors.line, stroke: colors.dotStroke, strokeWidth: 2 }
                : false
            }
            activeDot={{ r: 5, fill: colors.line, stroke: colors.dotStroke, strokeWidth: 2.5 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
