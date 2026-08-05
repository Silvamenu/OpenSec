import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { CONCEPT_META, CONCEPT_IDS, type ConceptId } from '@/knowledge/concepts';
import { getConceptContent } from '@/knowledge';
import type { Category } from '@/core/types';

export default async function LearnIndexPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations('learn');
  const tCategories = await getTranslations('categories');

  const grouped = new Map<Category, ConceptId[]>();
  for (const id of CONCEPT_IDS) {
    const category = CONCEPT_META[id].category;
    const list = grouped.get(category);
    if (list) list.push(id);
    else grouped.set(category, [id]);
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-14">
      <h1 className="text-fg text-3xl font-semibold tracking-tight">{t('title')}</h1>
      <p className="text-fg-muted mt-3 max-w-2xl leading-relaxed">{t('subtitle')}</p>

      <div className="mt-12 space-y-10">
        {[...grouped.entries()].map(([category, ids]) => (
          <section key={category}>
            <h2 className="text-fg-subtle mb-4 text-xs tracking-wide uppercase">
              {tCategories(category)}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {ids.map((id) => {
                const concept = getConceptContent(id, locale as Locale);
                return (
                  <Link
                    key={id}
                    href={`/${locale}/aprender/${id}`}
                    className="border-border bg-surface/40 hover:bg-surface-hover hover:border-border-strong group rounded-lg border p-4 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-fg group-hover:text-accent text-sm font-medium transition-colors">
                        {concept.term}
                      </h3>
                      <span className="text-fg-subtle border-border rounded border px-1.5 py-0.5 text-[10px]">
                        {t(`level.${concept.level}`)}
                      </span>
                    </div>
                    <p className="text-fg-muted mt-2 line-clamp-3 text-sm leading-relaxed">
                      {concept.short}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
