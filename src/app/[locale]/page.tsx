import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { DomainInput } from '@/components/scan/DomainInput';

export default async function HomePage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  const points = [
    { title: t('differentiator.point1'), body: t('differentiator.point1Body') },
    { title: t('differentiator.point2'), body: t('differentiator.point2Body') },
    { title: t('differentiator.point3'), body: t('differentiator.point3Body') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="flex flex-col items-center py-20 text-center sm:py-28">
        <h1 className="text-fg max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          {t('title')}
        </h1>
        <p className="text-fg-muted mt-4 max-w-xl text-base text-balance">{t('subtitle')}</p>

        <div className="mt-8 flex w-full justify-center">
          <DomainInput autoFocus />
        </div>

        <p className="text-fg-subtle mt-4 text-xs">
          <Link
            href={`/${locale}/sobre`}
            className="hover:text-fg underline underline-offset-2 transition-colors"
          >
            {t('ethics')}
          </Link>
        </p>
      </section>

      {/* A resposta para "por que usar o OpenSec e nao o SecurityHeaders?" */}
      <section className="border-border border-t py-16">
        <h2 className="text-fg text-2xl font-medium tracking-tight">
          {t('differentiator.title')}
        </h2>
        <p className="text-fg-muted mt-3 max-w-2xl leading-relaxed">{t('differentiator.body')}</p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {points.map((point) => (
            <div key={point.title} className="border-border bg-surface/40 rounded-xl border p-5">
              <h3 className="text-fg text-sm font-medium">{point.title}</h3>
              <p className="text-fg-muted mt-2 text-sm leading-relaxed">{point.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
