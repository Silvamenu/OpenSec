import { getTranslations } from 'next-intl/server';

export async function SiteFooter() {
  const t = await getTranslations('report');

  return (
    <footer className="border-border/60 no-print mt-20 border-t">
      <div className="text-fg-subtle mx-auto max-w-6xl px-5 py-8 text-xs leading-relaxed">
        {/* Esta frase e a diferenca entre uma ferramenta crivel e uma que um
            engenheiro de seguranca descarta. Ela fica visivel, nao escondida. */}
        <p className="max-w-3xl">{t('disclaimer')}</p>
        <p className="mt-3">
          OpenSec · <span className="font-mono">v0.1</span> ·{' '}
          <a
            href="https://github.com/Silvamenu/OpenSec"
            className="hover:text-fg underline underline-offset-2 transition-colors"
          >
            github.com/Silvamenu/OpenSec
          </a>
        </p>
      </div>
    </footer>
  );
}
