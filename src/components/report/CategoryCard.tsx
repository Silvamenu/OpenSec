import { useTranslations } from 'next-intl';
import type { CategoryScore } from '@/core/types';
import { bar } from '@/scoring/grade';
import { Stars } from './ScoreGauge';
import { cn } from '@/lib/cn';

const STATUS_ICON: Record<string, string> = {
  ok: '✔',
  warn: '⚠',
  fail: '✖',
  na: '—',
  error: '—',
};

const STATUS_COLOR: Record<string, string> = {
  ok: 'text-ok',
  warn: 'text-warn',
  fail: 'text-fail',
  na: 'text-fg-subtle',
  error: 'text-fg-subtle',
};

export function CategoryCard(props: { category: CategoryScore }) {
  const t = useTranslations('categories');
  const tScan = useTranslations('scan');
  const { category } = props;
  const score = category.score;

  return (
    <div className="border-border bg-surface/40 rounded-lg border p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-fg text-sm font-medium">{t(category.category)}</span>
        <span className={cn('text-sm', STATUS_COLOR[category.status])} aria-hidden>
          {STATUS_ICON[category.status]}
        </span>
      </div>

      {score === null ? (
        <div className="mt-3">
          <p className="text-fg-subtle text-sm">{tScan('notEvaluated')}</p>
          <p className="text-fg-subtle mt-1 text-xs leading-relaxed">
            {tScan('notEvaluatedReason')}
          </p>
        </div>
      ) : (
        <>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-fg text-2xl font-semibold tabular-nums">{score}</span>
            <Stars count={category.stars} />
          </div>
          <div
            className={cn('mt-2 font-mono text-xs', STATUS_COLOR[category.status])}
            aria-hidden
          >
            {bar(score, 10)}
          </div>
        </>
      )}
    </div>
  );
}
