import { gradeFor } from '@/scoring/grade';
import { cn } from '@/lib/cn';

const TONE_COLOR: Record<string, string> = {
  excellent: 'var(--color-ok)',
  good: 'var(--color-ok)',
  fair: 'var(--color-warn)',
  poor: 'var(--color-warn)',
  critical: 'var(--color-fail)',
};

/**
 * Medidor de nota: arco SVG puro via stroke-dasharray. Sem JavaScript, sem
 * biblioteca de grafico — renderiza identicamente no servidor e no cliente.
 */
export function ScoreGauge(props: { score: number | null; label: string; className?: string }) {
  const radius = 68;
  const circumference = Math.PI * radius; // semicirculo
  const pct = props.score === null ? 0 : Math.max(0, Math.min(100, props.score)) / 100;
  const color = props.score === null ? 'var(--color-fg-subtle)' : TONE_COLOR[gradeFor(props.score).tone]!;

  return (
    <div className={cn('relative flex flex-col items-center', props.className)}>
      <svg viewBox="0 0 160 92" className="w-44" role="img" aria-label={`${props.score ?? '—'}/100`}>
        <path
          d="M 12 82 A 68 68 0 0 1 148 82"
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 12 82 A 68 68 0 0 1 148 82"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${circumference * pct} ${circumference}`}
          style={{ transition: 'stroke-dasharray 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>

      <div className="absolute inset-x-0 top-8 flex flex-col items-center">
        <span className="text-5xl font-semibold tracking-tight tabular-nums" style={{ color }}>
          {props.score ?? '—'}
        </span>
        <span className="text-fg-subtle text-xs">/ 100</span>
      </div>

      <span className="mt-1 text-sm font-medium" style={{ color }}>
        {props.label}
      </span>
    </div>
  );
}

/** Estrelas de impacto: ★★★★☆ */
export function Stars(props: { count: number; max?: number; className?: string }) {
  const max = props.max ?? 5;
  return (
    <span className={cn('text-warn font-mono text-sm tracking-tight', props.className)} aria-label={`${props.count}/${max}`}>
      {'★'.repeat(props.count)}
      <span className="text-fg-subtle">{'☆'.repeat(Math.max(0, max - props.count))}</span>
    </span>
  );
}
