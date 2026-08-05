import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { ScanRunner } from '@/components/scan/ScanRunner';
import { glossaryEntriesFor, relationCopyFor } from '@/lib/glossary-server';

export async function generateMetadata(props: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await props.params;
  return { title: decodeURIComponent(domain) };
}

export default async function ScanPage(props: {
  params: Promise<{ locale: string; domain: string }>;
}) {
  const { locale, domain } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations('scan');

  // Payload do glossario montado no servidor: o cliente recebe so o necessario
  // para o tooltip e o painel de correlacao.
  const glossaryEntries = glossaryEntriesFor(locale as Locale);
  const relationCopy = relationCopyFor(locale as Locale);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <ScanRunner
        domain={decodeURIComponent(domain)}
        glossaryEntries={glossaryEntries}
        relationCopy={relationCopy}
      />

      <div className="no-print mt-10 flex justify-center">
        <Link
          href={`/${locale}`}
          className="text-fg-subtle hover:text-fg text-sm underline underline-offset-2 transition-colors"
        >
          ← {t('newScan')}
        </Link>
      </div>
    </div>
  );
}
