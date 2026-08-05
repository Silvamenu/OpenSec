'use client';

import { useTranslations } from 'next-intl';
import type { AnalyzerResult, CertificateInfo, TlsVersionResult } from '@/core/types';
import type { TlsData } from '@/analyzers/tls';
import type { CertificateData } from '@/analyzers/certificate';
import { cn } from '@/lib/cn';

/**
 * Evidencia bruta do que foi observado.
 *
 * Existe porque uma afirmacao como "este dominio aceita TLS 1.0" nao e
 * verificavel sozinha: dominios grandes atendem por varios endpoints com
 * configuracoes diferentes, e o resultado depende de qual respondeu. Mostrando
 * o IP sondado e a cifra negociada, quem le consegue reproduzir com openssl e
 * conferir — que e a diferenca entre um relatorio confiavel e um oraculo.
 */

const SUPPORT_STYLE: Record<string, string> = {
  supported: 'text-ok',
  unsupported: 'text-fg-subtle',
  untested: 'text-warn',
  error: 'text-fg-subtle',
};

/** Versoes legadas em verde seria enganoso: aqui "suportado" e o problema. */
const LEGACY = new Set(['TLSv1', 'TLSv1.1']);

function supportTone(v: TlsVersionResult): string {
  if (v.support === 'supported' && LEGACY.has(v.version)) return 'text-fail';
  return SUPPORT_STYLE[v.support] ?? 'text-fg-subtle';
}

function Row(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-border/50 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b py-2 last:border-b-0">
      <dt className="text-fg-subtle text-xs">{props.label}</dt>
      <dd className="text-fg font-mono text-xs break-all">{props.children}</dd>
    </div>
  );
}

export function TechnicalDetails(props: { results: AnalyzerResult[] }) {
  const t = useTranslations('report');

  const tls = props.results.find((r) => r.id === 'tls')?.data as TlsData | undefined;
  const cert = (props.results.find((r) => r.id === 'certificate')?.data as CertificateData | undefined)
    ?.certificate;

  if (!tls && !cert) return null;

  return (
    <details className="border-border bg-surface/30 group rounded-xl border">
      <summary className="text-fg-subtle hover:text-fg flex cursor-pointer items-center gap-2 px-5 py-3 text-xs tracking-wide uppercase transition-colors">
        <span className="transition-transform group-open:rotate-90">▸</span>
        {t('technical')}
      </summary>

      <div className="grid gap-6 px-5 pb-5 sm:grid-cols-2">
        {tls && (
          <section>
            <h3 className="text-fg mb-2 text-sm font-medium">{t('tlsVersions')}</h3>

            {tls.resolvedIp && (
              <p className="text-fg-subtle mb-3 text-xs">
                {t('endpoint')}: <span className="text-fg-muted font-mono">{tls.resolvedIp}</span>
              </p>
            )}

            <table className="w-full text-xs">
              <tbody>
                {tls.versions.map((v) => (
                  <tr key={v.version} className="border-border/50 border-b last:border-b-0">
                    <td className="text-fg-muted py-2 font-mono">{v.version}</td>
                    <td className={cn('py-2 font-medium', supportTone(v))}>
                      {t(`support.${v.support}`)}
                    </td>
                    <td className="text-fg-subtle py-2 text-right font-mono break-all">
                      {v.cipher ?? v.detail ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-fg-subtle mt-3 text-[11px] leading-relaxed">{t('reproduce')}</p>
          </section>
        )}

        {cert && <CertificateBlock cert={cert} />}
      </div>
    </details>
  );
}

function CertificateBlock({ cert }: { cert: CertificateInfo }) {
  const t = useTranslations('report');

  return (
    <section>
      <h3 className="text-fg mb-2 text-sm font-medium">{t('certificate')}</h3>
      <dl>
        <Row label={t('issuer')}>{cert.issuerCN ?? '—'}</Row>
        <Row label={t('subject')}>{cert.subjectCN ?? '—'}</Row>
        <Row label={t('signature')}>
          {cert.signatureAlgorithm
            ? `${cert.signatureAlgorithm}${cert.hashAlgorithm ? ` / ${cert.hashAlgorithm}` : ''}`
            : '—'}
        </Row>
        <Row label={t('key')}>
          {cert.keyType ? `${cert.keyType}${cert.keyBits ? ` ${cert.keyBits} bits` : ''}` : '—'}
        </Row>
        <Row label={t('expiresIn')}>{t('days', { count: cert.daysUntilExpiry })}</Row>
        <Row label={t('chain')}>{cert.chainLength}</Row>
        {cert.subjectAltNames.length > 0 && (
          <Row label={t('sans')}>
            {cert.subjectAltNames.slice(0, 6).join(', ')}
            {cert.subjectAltNames.length > 6 && ` +${cert.subjectAltNames.length - 6}`}
          </Row>
        )}
      </dl>
    </section>
  );
}
