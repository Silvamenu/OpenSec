import type { FindingId } from '@/knowledge/meta';

/**
 * Tokenizador e avaliador de Content-Security-Policy.
 *
 * Funcao pura: recebe strings, devolve IDs de finding. Sem rede, sem I/O — e o
 * que torna a tabela de testes possivel.
 */

export type CspDirectives = Map<string, string[]>;

export function parseCsp(policy: string): CspDirectives {
  const directives: CspDirectives = new Map();
  for (const segment of policy.split(';')) {
    const parts = segment.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;
    const name = parts[0]!.toLowerCase();
    // Diretiva repetida: o navegador honra a PRIMEIRA e ignora as seguintes.
    if (!directives.has(name)) directives.set(name, parts.slice(1));
  }
  return directives;
}

const WILDCARD_SOURCES = new Set(['*', 'http:', 'https:', 'data:']);

/** Diretiva efetiva para scripts, considerando o fallback para default-src. */
function effectiveScriptSrc(directives: CspDirectives): string[] | undefined {
  return directives.get('script-src') ?? directives.get('default-src');
}

export interface CspEvaluation {
  findings: FindingId[];
  /** Parametros por finding, para interpolar na copia. */
  params: Partial<Record<FindingId, Record<string, string>>>;
}

export function evaluateCsp(
  enforced: string | null,
  reportOnly: string | null,
): CspEvaluation {
  const findings: FindingId[] = [];
  const params: CspEvaluation['params'] = {};

  if (!enforced) {
    if (reportOnly) {
      findings.push('headers.csp.report-only-only');
    } else {
      findings.push('headers.csp.missing');
    }
    return { findings, params };
  }

  const directives = parseCsp(enforced);
  const scriptSrc = effectiveScriptSrc(directives);

  if (!directives.has('default-src') && !directives.has('script-src')) {
    findings.push('headers.csp.no-default-src');
  }

  if (scriptSrc) {
    const sources = scriptSrc.map((s) => s.toLowerCase());
    const hasNonceOrHash = sources.some(
      (s) => s.startsWith("'nonce-") || s.startsWith("'sha256-") || s.startsWith("'sha384-"),
    );

    if (sources.includes("'unsafe-inline'")) {
      // Nuance que a maioria dos scanners erra: quando ha nonce ou hash junto,
      // navegadores modernos IGNORAM o 'unsafe-inline'. Continua valendo um
      // aviso (navegadores antigos o respeitam), mas nao e a mesma falha.
      if (hasNonceOrHash) {
        findings.push('headers.csp.unsafe-inline-with-nonce');
      } else {
        findings.push('headers.csp.unsafe-inline');
      }
    }

    if (sources.includes("'unsafe-eval'")) findings.push('headers.csp.unsafe-eval');

    const wildcard = sources.find((s) => WILDCARD_SOURCES.has(s));
    if (wildcard) {
      findings.push('headers.csp.wildcard-source');
      params['headers.csp.wildcard-source'] = { source: wildcard };
    }
  }

  if (!directives.has('frame-ancestors')) {
    findings.push('headers.csp.no-frame-ancestors');
  }

  return { findings, params };
}
