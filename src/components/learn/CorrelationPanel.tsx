'use client';

import { useTranslations } from 'next-intl';
import { correlate, relationKey, type PathStep } from '@/knowledge/graph';
import { cn } from '@/lib/cn';
import { useGlossary } from './GlossaryProvider';

/**
 * Bandeja de correlacao: o Ctrl+clique em dois termos aparece aqui.
 *
 * Tres respostas possiveis, e a terceira e a que importa para a credibilidade
 * do produto: quando nao existe caminho conhecido no grafo, dizemos isso em vez
 * de inventar uma relacao plausivel.
 */
export function CorrelationPanel() {
  const glossary = useGlossary();
  const t = useTranslations('glossary');
  const tKind = useTranslations('relationKind');
  const tKindRev = useTranslations('relationKindReversed');

  if (!glossary || glossary.selection.length === 0) return null;

  const [first, second] = glossary.selection;
  const result = first && second ? correlate(first, second) : null;

  const nameOf = (id: string): string => glossary.entries[id]?.term ?? id;

  const renderStep = (step: PathStep, index: number) => {
    const explanation = glossary.relationCopy[relationKey(step)];
    const [from, to] = step.reversed ? [step.to, step.from] : [step.from, step.to];
    const verb = step.reversed ? tKindRev(step.kind) : tKind(step.kind);

    return (
      <li key={`${relationKey(step)}-${index}`} className="border-border/60 border-t pt-3 first:border-0 first:pt-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="text-fg font-medium">{nameOf(from)}</span>
          <span className="text-accent font-mono text-xs">— {verb} →</span>
          <span className="text-fg font-medium">{nameOf(to)}</span>
        </p>
        {explanation && (
          <p className="text-fg-muted mt-1.5 text-sm leading-relaxed">{explanation}</p>
        )}
      </li>
    );
  };

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-50 px-4 pb-4">
      <div className="border-border bg-surface mx-auto max-w-3xl rounded-xl border p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-fg-subtle text-xs tracking-wide uppercase">{t('comparing')}</span>
            {glossary.selection.map((id) => (
              <span
                key={id}
                className="border-border bg-surface-hover rounded-md border px-2 py-0.5 font-mono text-xs"
              >
                {nameOf(id)}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => glossary.clearSelection()}
            className="text-fg-subtle hover:text-fg text-xs transition-colors"
          >
            {t('clear')} ✕
          </button>
        </div>

        <div className="mt-3">
          {!second && <p className="text-fg-muted text-sm">{t('selectSecond')}</p>}

          {result && result.kind === 'none' && (
            <div className="border-border-strong border-l-2 pl-3">
              <p className="text-fg text-sm">{t('noRelation')}</p>
              <p className="text-fg-subtle mt-1 text-xs">{t('noRelationBody')}</p>
            </div>
          )}

          {result && result.kind !== 'none' && (
            <>
              {result.kind === 'indirect' && (
                <p className="text-fg-subtle mb-2 text-xs">
                  {t('viaPath', { count: result.steps.length })}
                </p>
              )}
              <ul className={cn('space-y-3')}>{result.steps.map(renderStep)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
