import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { LanguageSwitcher } from './LanguageSwitcher';

export async function SiteHeader() {
  const t = await getTranslations('nav');
  const locale = await getLocale();

  return (
    <header className="border-border/60 sticky top-0 z-40 border-b bg-[var(--color-bg)]/85 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-5">
        <Link href={`/${locale}`} className="flex items-center gap-2 font-medium tracking-tight">
          <span
            aria-hidden
            className="bg-accent inline-block size-2 rounded-full shadow-[0_0_12px_var(--color-accent)]"
          />
          OpenSec
        </Link>

        <nav className="text-fg-muted flex items-center gap-5 text-sm">
          <Link href={`/${locale}/aprender`} className="hover:text-fg transition-colors">
            {t('learn')}
          </Link>
          <Link href={`/${locale}/sobre`} className="hover:text-fg transition-colors">
            {t('about')}
          </Link>
        </nav>

        <div className="ml-auto">
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
