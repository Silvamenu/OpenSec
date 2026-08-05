import { useTranslations } from 'next-intl';
import type { Finding } from '@/core/types';
import type { ResolvedFinding } from '@/knowledge';
import { renderCopy } from '@/knowledge';
import { RichText } from '@/components/learn/RichText';
import { Stars } from './ScoreGauge';
import { CopyButton } from './CopyButton';
import { cn } from '@/lib/cn';

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'border-fail/50 text-fail bg-fail/10',
  high: 'border-fail/40 text-fail bg-fail/5',
  medium: 'border-warn/40 text-warn bg-warn/5',
  low: 'border-border-strong text-fg-muted',
  info: 'border-border text-fg-subtle',
};

/**
 * O card que responde "por que usar o OpenSec?".
 *
 * Em vez de "CSP — FAIL", entrega: o que e, por que importa para o negocio em
 * linguagem simples, impacto em estrelas, tempo estimado e o trecho de
 * configuracao pronto para colar. E aqui que a ferramenta ensina em vez de so
 * apontar.
 */
export function RecommendationCard(props: {
  finding: Finding;
  content: ResolvedFinding;
  index: number;
}) {
  const t = useTranslations('report');
  const tSeverity = useTranslations('severity');
  const tEffort = useTranslations('effort');
  const { content, finding } = props;
  const minutes = content.meta.estimatedMinutes;

  return (
    <article className="border-border bg-surface/40 rounded-xl border p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="text-fg-subtle mt-0.5 font-mono text-xs tabular-nums">
            {String(props.index + 1).padStart(2, '0')}
          </span>
          <div>
            <h3 className="text-fg font-medium">{renderCopy(content.title, finding.params)}</h3>
            {/* `what` tambem carrega marcacao [[conceito|texto]]. Renderizar com
                renderCopy puro fazia a marcacao vazar crua para a tela. */}
            <div className="text-fg-muted mt-1 text-sm">
              <RichText>{renderCopy(content.what, finding.params)}</RichText>
            </div>
          </div>
        </div>

        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
            SEVERITY_STYLE[finding.severity],
          )}
        >
          {tSeverity(finding.severity)}
        </span>
      </header>

      <div className="mt-4 space-y-3 pl-0 sm:pl-8">
        <div>
          <h4 className="text-fg-subtle text-xs tracking-wide uppercase">{t('impact')}</h4>
          <div className="text-fg-muted mt-1 space-y-2 text-sm leading-relaxed">
            <RichText>{renderCopy(content.impact, finding.params)}</RichText>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="flex items-center gap-2">
            <span className="text-fg-subtle text-xs tracking-wide uppercase">{t('impact')}</span>
            <Stars count={content.meta.impactStars} />
          </span>
          <span className="flex items-center gap-2">
            <span className="text-fg-subtle text-xs tracking-wide uppercase">
              {t('estimatedTime')}
            </span>
            <span className="text-fg-muted font-mono text-xs">
              {minutes >= 60 ? t('hours', { count: Math.round(minutes / 60) }) : t('minutes', { count: minutes })}
            </span>
          </span>
          <span className="border-border text-fg-subtle rounded border px-2 py-0.5 text-xs">
            {tEffort(content.meta.effort)}
          </span>
        </div>

        <div>
          <h4 className="text-fg-subtle text-xs tracking-wide uppercase">{t('howToFix')}</h4>
          <div className="text-fg-muted mt-1 space-y-2 text-sm leading-relaxed">
            <RichText>{renderCopy(content.howToFix, finding.params)}</RichText>
          </div>

          {content.meta.fixSnippet && (
            <div className="border-border bg-bg mt-3 overflow-hidden rounded-lg border">
              <div className="border-border/60 flex items-center justify-between border-b px-3 py-1.5">
                <span className="text-fg-subtle font-mono text-xs">
                  {content.meta.fixSnippet.lang}
                </span>
                <CopyButton value={content.meta.fixSnippet.code} />
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
                <code>{content.meta.fixSnippet.code}</code>
              </pre>
            </div>
          )}
        </div>

        {content.docs.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="text-fg-subtle tracking-wide uppercase">{t('docs')}</span>
            {content.docs.map((doc) => (
              <a
                key={doc.url}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent hover:underline"
              >
                {doc.label} ↗
              </a>
            ))}
          </div>
        )}

        {finding.evidence && (
          <details className="text-xs">
            <summary className="text-fg-subtle hover:text-fg cursor-pointer transition-colors">
              {t('evidence')}
            </summary>
            <pre className="border-border bg-bg mt-2 overflow-x-auto rounded border p-2 font-mono break-all whitespace-pre-wrap">
              {finding.evidence}
            </pre>
          </details>
        )}
      </div>
    </article>
  );
}
