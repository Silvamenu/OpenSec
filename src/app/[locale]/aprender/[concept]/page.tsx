import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { CONCEPT_IDS, isConceptId } from '@/knowledge/concepts';
import { getConceptContent, getRelationExplanation } from '@/knowledge';
import { neighboursOf, relationKey } from '@/knowledge/graph';
import { RichText } from '@/components/learn/RichText';
import { GlossaryProvider } from '@/components/learn/GlossaryProvider';
import { CorrelationPanel } from '@/components/learn/CorrelationPanel';
import { glossaryEntriesFor, relationCopyFor } from '@/lib/glossary-server';

export function generateStaticParams(): Array<{ locale: string; concept: string }> {
  return routing.locales.flatMap((locale) =>
    CONCEPT_IDS.map((concept) => ({ locale, concept })),
  );
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string; concept: string }>;
}): Promise<Metadata> {
  const { locale, concept } = await props.params;
  if (!isConceptId(concept)) return {};
  const content = getConceptContent(concept, locale as Locale);
  return { title: content.term, description: content.short };
}

export default async function ConceptPage(props: {
  params: Promise<{ locale: string; concept: string }>;
}) {
  const { locale, concept } = await props.params;
  setRequestLocale(locale);
  if (!isConceptId(concept)) notFound();

  const t = await getTranslations('learn');
  const tKind = await getTranslations('relationKind');
  const tKindRev = await getTranslations('relationKindReversed');
  const content = getConceptContent(concept, locale as Locale);

  const neighbours = neighboursOf(concept);
  const entries = glossaryEntriesFor(locale as Locale);
  const relationCopy = relationCopyFor(locale as Locale);

  return (
    <GlossaryProvider entries={entries} relationCopy={relationCopy}>
      <article className="mx-auto max-w-3xl px-5 py-14">
        <Link
          href={`/${locale}/aprender`}
          className="text-fg-subtle hover:text-fg text-sm transition-colors"
        >
          ← {t('backToIndex')}
        </Link>

        <h1 className="text-fg mt-6 text-3xl font-semibold tracking-tight">{content.term}</h1>
        <p className="text-fg-muted mt-3 text-lg leading-relaxed">{content.short}</p>

        <section className="mt-10">
          <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">{t('whatIs')}</h2>
          <div className="text-fg-muted space-y-4 leading-relaxed">
            <RichText>{content.full}</RichText>
          </div>
        </section>

        {content.example && (
          <section className="mt-10">
            <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">{t('example')}</h2>
            <pre className="border-border bg-surface overflow-x-auto rounded-lg border p-4 font-mono text-xs leading-relaxed">
              <code>{content.example}</code>
            </pre>
          </section>
        )}

        {/* Vizinhos no grafo: cada aresta vem com a explicacao de POR QUE os
            dois conceitos se relacionam, nao apenas um link solto. */}
        {neighbours.length > 0 && (
          <section className="mt-10">
            <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">{t('related')}</h2>
            <ul className="space-y-3">
              {neighbours.map((entry, index) => {
                const key = relationKey({ ...entry.relation, reversed: entry.reversed });
                const explanation = getRelationExplanation(key, locale as Locale);
                const verb = entry.reversed
                  ? tKindRev(entry.relation.kind)
                  : tKind(entry.relation.kind);
                const other = entries[entry.neighbour]?.term ?? entry.neighbour;

                return (
                  <li
                    key={`${key}-${index}`}
                    className="border-border bg-surface/40 rounded-lg border p-4"
                  >
                    <p className="flex flex-wrap items-center gap-x-2 text-sm">
                      <span className="text-fg-subtle">{content.term}</span>
                      <span className="text-accent font-mono text-xs">— {verb} →</span>
                      <Link
                        href={`/${locale}/aprender/${entry.neighbour}`}
                        className="text-fg hover:text-accent font-medium transition-colors"
                      >
                        {other}
                      </Link>
                    </p>
                    {explanation && (
                      <p className="text-fg-muted mt-2 text-sm leading-relaxed">{explanation}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {content.resources.length > 0 && (
          <section className="mt-10">
            <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">
              {t('resources')}
            </h2>
            <ul className="space-y-2">
              {content.resources.map((resource) => (
                <li key={resource.url}>
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent inline-flex items-center gap-2 text-sm hover:underline"
                  >
                    <span className="border-border text-fg-subtle rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                      {resource.kind}
                    </span>
                    {resource.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-fg-subtle mt-12 text-xs">{t('hintCtrlClick')}</p>
      </article>

      <CorrelationPanel />
    </GlossaryProvider>
  );
}
