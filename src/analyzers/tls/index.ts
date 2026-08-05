import type { Analyzer, AnalyzerResult, Finding, ScanContext, TlsVersionResult } from '@/core/types';
import { FINDING_META } from '@/knowledge/meta';

export interface TlsData {
  versions: TlsVersionResult[];
  negotiatedCiphers: string[];
  /** True quando nosso proprio OpenSSL impediu testar alguma versao legada. */
  hasUntested: boolean;
  /**
   * IP efetivamente sondado.
   *
   * Sem isto o relatorio afirma "este dominio aceita TLS 1.0" sem dizer QUEM
   * respondeu. Dominios grandes atendem por dezenas de endpoints anycast com
   * configuracoes diferentes, e o resultado varia conforme a origem da consulta
   * — registrar o IP e o que torna o achado reproduzivel por quem le.
   */
  resolvedIp: string | null;
}

function findingFor(id: keyof typeof FINDING_META, params?: Record<string, string>): Finding {
  const meta = FINDING_META[id];
  return {
    id,
    severity: meta.defaultSeverity,
    weight: meta.defaultWeight,
    ...(params ? { params } : {}),
  };
}

/** Cifras sem forward secrecy: troca de chave RSA estatica ou DH nao efemero. */
function lacksForwardSecrecy(cipher: string): boolean {
  const upper = cipher.toUpperCase();
  if (upper.startsWith('TLS_')) return false; // suites TLS 1.3 sao sempre PFS
  return !upper.includes('ECDHE') && !upper.includes('DHE');
}

export const tlsAnalyzer: Analyzer<TlsData> = {
  id: 'tls',
  category: 'tls',
  labelKey: 'analyzers.tls',
  phase: 0,
  budgetMs: 15_000,

  async run(ctx: ScanContext): Promise<AnalyzerResult<TlsData>> {
    const startedAt = Date.now();
    const versions = await ctx.tls.probeVersions();

    // Consulta ja resolvida e cacheada pelo CachingResolver durante a sondagem,
    // entao isto nao gasta uma query nova do orcamento.
    const answer = await ctx.dns.a(ctx.domain);
    const resolvedIp = answer.kind === 'ok' ? (answer.records[0] ?? null) : null;

    const by = (v: string): TlsVersionResult | undefined => versions.find((r) => r.version === v);
    const tls10 = by('TLSv1');
    const tls11 = by('TLSv1.1');
    const tls12 = by('TLSv1.2');
    const tls13 = by('TLSv1.3');

    const negotiatedCiphers = versions
      .filter((v) => v.support === 'supported' && v.cipher)
      .map((v) => v.cipher!);

    const hasUntested = versions.some((v) => v.support === 'untested');

    // Se nenhuma versao pode ser testada, nao ha nada a afirmar. Reportar
    // "inseguro" aqui seria mentir: nao chegamos a falar com o servidor.
    const everyProbeFailed = versions.every((v) => v.support === 'error');
    if (everyProbeFailed) {
      return {
        id: 'tls',
        category: 'tls',
        status: 'error',
        score: null,
        findings: [],
        data: { versions, negotiatedCiphers, hasUntested, resolvedIp },
        error: {
          code: 'TLS_UNREACHABLE',
          message: versions[0]?.detail ?? 'Nao foi possivel completar o handshake TLS.',
        },
        durationMs: Date.now() - startedAt,
      };
    }

    const findings: Finding[] = [];

    if (tls10?.support === 'supported') findings.push(findingFor('tls.legacy.tls10'));
    if (tls11?.support === 'supported') findings.push(findingFor('tls.legacy.tls11'));
    if (tls12?.support === 'unsupported' && tls13?.support !== 'supported') {
      findings.push(findingFor('tls.modern.no-tls12'));
    }
    if (tls13?.support === 'unsupported') findings.push(findingFor('tls.modern.no-tls13'));

    if (negotiatedCiphers.length > 0 && negotiatedCiphers.every(lacksForwardSecrecy)) {
      findings.push(
        findingFor('tls.forward-secrecy.missing', { cipher: negotiatedCiphers[0]! }),
      );
    }

    // Honestidade: quando o nosso stack impediu a sonda, dizemos isso em vez de
    // deixar o usuario supor que a versao legada esta desativada no servidor.
    if (hasUntested) {
      const untested = versions.filter((v) => v.support === 'untested').map((v) => v.version);
      findings.push(findingFor('tls.version.untested', { versions: untested.join(', ') }));
    }

    const deduction = findings.reduce((sum, f) => sum + f.weight, 0);
    const score = Math.max(0, Math.min(100, 100 - deduction));

    return {
      id: 'tls',
      category: 'tls',
      status: score >= 90 ? 'ok' : score >= 60 ? 'warn' : 'fail',
      score,
      findings,
      data: { versions, negotiatedCiphers, hasUntested, resolvedIp },
      durationMs: Date.now() - startedAt,
    };
  },
};
