'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ScanReport } from '@/core/types';
import type { Locale } from '@/i18n/routing';
import { getFindingContent, renderCopy } from '@/knowledge';
import { isFindingId } from '@/knowledge/meta';
import { gradeFor } from '@/scoring/grade';
import { ProgressMeter } from './Meter';
import { ScoreGauge } from './ScoreGauge';
import { CategoryCard } from './CategoryCard';
import { RecommendationCard } from './RecommendationCard';
import { TechnicalDetails } from './TechnicalDetails';
import { RichText } from '@/components/learn/RichText';

/**
 * A arvore de renderizacao do relatorio.
 *
 * Recebe props puras, entao a MESMA arvore serve o resultado do streaming e uma
 * futura URL compartilhavel — nao existe segunda implementacao para manter em
 * sincronia.
 */
export function ReportView(props: { report: ScanReport }) {
  const t = useTranslations('report');
  const tGrade = useTranslations('grade');
  const locale = useLocale() as Locale;
  const { report } = props;

  const grade = report.overallScore === null ? null : gradeFor(report.overallScore);
  const gradeLabel = grade ? tGrade(grade.labelKey.replace('grade.', '')) : '—';

  const recommendations = report.recommendations.filter((f) => isFindingId(f.id));
  const notices = report.notices.filter((f) => isFindingId(f.id));

  return (
    <div className="space-y-10">
      {/* Heroi: nota, barra e veredito */}
      <section className="border-border bg-surface/30 flex flex-col items-center gap-6 rounded-xl border p-6 sm:flex-row sm:items-center sm:gap-10">
        <ScoreGauge score={report.overallScore} label={gradeLabel} />

        <div className="min-w-0 flex-1">
          <h1 className="text-fg text-xl font-medium tracking-tight break-all">
            {report.displayDomain}
          </h1>
          {report.overallScore !== null && (
            <ProgressMeter score={report.overallScore} showTicks className="mt-3 max-w-sm" />
          )}
          <p className="text-fg-subtle mt-3 font-mono text-xs">
            {new Date(report.finishedAt).toLocaleString(locale)} ·{' '}
            {(report.durationMs / 1000).toFixed(1)}s · engine {report.engineVersion}
          </p>
        </div>
      </section>

      {/* Categorias */}
      <section>
        <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">{t('categories')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {report.categories.map((category) => (
            <CategoryCard key={category.category} category={category} />
          ))}
        </div>
      </section>

      {/* Observacoes — CDN detectada, WAF bloqueando, versoes nao testadas */}
      {notices.length > 0 && (
        <section>
          <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">{t('notices')}</h2>
          <div className="space-y-3">
            {notices.map((finding, index) => {
              const content = getFindingContent(finding.id, locale);
              return (
                <div
                  key={`${finding.id}-${index}`}
                  className="border-info/40 bg-info/5 rounded-lg border-l-2 py-2 pl-3"
                >
                  <p className="text-fg text-sm font-medium">
                    {renderCopy(content.title, finding.params)}
                  </p>
                  <div className="text-fg-muted mt-1 space-y-2 text-sm leading-relaxed">
                    <RichText>{renderCopy(content.impact, finding.params)}</RichText>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recomendacoes priorizadas: severidade x peso / esforco */}
      <section>
        <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">
          {t('recommendations')}
        </h2>
        {recommendations.length === 0 ? (
          <p className="text-fg-muted border-border rounded-lg border border-dashed p-6 text-center text-sm">
            {t('recommendationsEmpty')}
          </p>
        ) : (
          <div className="space-y-4">
            {recommendations.map((finding, index) => (
              <RecommendationCard
                key={`${finding.id}-${index}`}
                finding={finding}
                content={getFindingContent(finding.id, locale)}
                index={index}
              />
            ))}
          </div>
        )}
      </section>

      {/* Evidencia bruta: o IP sondado e a cifra negociada tornam cada achado
          reproduzivel com openssl, em vez de exigir confianca no scanner. */}
      <TechnicalDetails results={report.results} />
    </div>
  );
}
