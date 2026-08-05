'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { locales } from '@/i18n/routing';
import { cn } from '@/lib/cn';

const LABELS: Record<string, string> = { 'pt-BR': 'PT', en: 'EN' };

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('nav');

  function switchTo(target: string): void {
    // Troca apenas o primeiro segmento; o resto do caminho e preservado, entao
    // o usuario continua na mesma pagina no outro idioma.
    const segments = pathname.split('/');
    segments[1] = target;
    router.replace(segments.join('/') || `/${target}`);
  }

  return (
    <div
      className="border-border flex items-center gap-0.5 rounded-md border p-0.5"
      role="group"
      aria-label={t('language')}
    >
      {locales.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => switchTo(value)}
          aria-current={value === locale ? 'true' : undefined}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium transition-colors',
            value === locale
              ? 'bg-surface-hover text-fg'
              : 'text-fg-subtle hover:text-fg hover:bg-surface',
          )}
        >
          {LABELS[value] ?? value}
        </button>
      ))}
    </div>
  );
}
