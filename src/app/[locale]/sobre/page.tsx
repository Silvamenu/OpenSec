import { getTranslations, setRequestLocale } from 'next-intl/server';
import { loadScanConfig } from '@/core/config';

/**
 * A pagina que torna a restricao etica verificavel em vez de so declarada.
 * Ela enumera literalmente toda requisicao que o scanner pode emitir.
 */
export default async function AboutPage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  const config = loadScanConfig();
  const pt = locale !== 'en';

  const does = pt
    ? [
        'Abre conexões TLS normais com o seu servidor, exatamente como um navegador faria, para descobrir quais versões do protocolo ele aceita.',
        'Lê o certificado que o servidor apresenta publicamente.',
        'Faz uma requisição GET à página inicial e lê os cabeçalhos de resposta.',
        'Faz uma requisição à versão HTTP (sem criptografia) para verificar se existe redirecionamento.',
        'Consulta registros DNS públicos do domínio.',
      ]
    : [
        'Opens ordinary TLS connections to your server, exactly as a browser would, to learn which protocol versions it accepts.',
        'Reads the certificate the server presents publicly.',
        'Makes one GET request to the homepage and reads the response headers.',
        'Makes one request to the plain HTTP version to check whether a redirect exists.',
        'Queries the public DNS records of the domain.',
      ];

  const doesNot = pt
    ? [
        'Não explora vulnerabilidades. Nenhuma requisição é construída para provocar erro, injetar dados ou contornar controles.',
        'Não faz força bruta, varredura de portas nem enumeração de diretórios.',
        'Não envia formulários, não tenta autenticação e não cria conteúdo no seu site.',
        'Não baixa arquivos além do limite necessário para identificar o tipo do recurso.',
        'Não armazena o conteúdo das suas páginas.',
      ]
    : [
        'Does not exploit vulnerabilities. No request is crafted to trigger errors, inject data, or bypass controls.',
        'Does not brute-force, port-scan, or enumerate directories.',
        'Does not submit forms, attempt authentication, or create content on your site.',
        'Does not download files beyond what is needed to identify a resource type.',
        'Does not store the content of your pages.',
      ];

  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="text-fg text-3xl font-semibold tracking-tight">{t('title')}</h1>

      <section className="mt-10">
        <h2 className="text-ok mb-3 text-sm font-medium">{t('doesTitle')}</h2>
        <ul className="text-fg-muted space-y-2 text-sm leading-relaxed">
          {does.map((item) => (
            <li key={item} className="border-ok/40 border-l-2 pl-3">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-fail mb-3 text-sm font-medium">{t('doesNotTitle')}</h2>
        <ul className="text-fg-muted space-y-2 text-sm leading-relaxed">
          {doesNot.map((item) => (
            <li key={item} className="border-fail/40 border-l-2 pl-3">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-fg-subtle mb-3 text-xs tracking-wide uppercase">
          {t('requestsTitle')}
        </h2>
        <dl className="border-border divide-border divide-y rounded-lg border text-sm">
          {[
            ['User-Agent', config.userAgent],
            [pt ? 'Máximo de requisições por análise' : 'Max requests per scan', String(config.maxRequestsPerScan)],
            [pt ? 'Máximo de consultas DNS' : 'Max DNS queries', String(config.maxDnsQueriesPerScan)],
            [pt ? 'Tempo limite total' : 'Total time limit', `${config.totalScanMs / 1000}s`],
            [pt ? 'Limite de leitura por resposta' : 'Response read limit', `${Math.round(config.maxBodyBytes / 1024)} KB`],
            [pt ? 'Redirecionamentos seguidos' : 'Redirects followed', String(config.maxRedirects)],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-2 px-4 py-2.5">
              <dt className="text-fg-muted">{label}</dt>
              <dd className="text-fg font-mono text-xs break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-fg-subtle mt-3 text-xs leading-relaxed">
          {pt
            ? 'No total, uma análise faz menos requisições do que um único carregamento de página num navegador comum.'
            : 'In total, one scan makes fewer requests than a single page load in an ordinary browser.'}
        </p>
      </section>
    </div>
  );
}
