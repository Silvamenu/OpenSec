import type { FindingId } from '@/knowledge/meta';

/** Parser e avaliador de Strict-Transport-Security. Funcao pura. */

export interface HstsPolicy {
  maxAge: number | null;
  includeSubDomains: boolean;
  preload: boolean;
}

export function parseHsts(value: string): HstsPolicy {
  const policy: HstsPolicy = { maxAge: null, includeSubDomains: false, preload: false };

  for (const rawToken of value.split(';')) {
    const token = rawToken.trim().toLowerCase();
    if (!token) continue;

    if (token === 'includesubdomains') {
      policy.includeSubDomains = true;
    } else if (token === 'preload') {
      policy.preload = true;
    } else if (token.startsWith('max-age')) {
      const [, raw] = token.split('=');
      const parsed = Number.parseInt((raw ?? '').replace(/"/g, '').trim(), 10);
      // Primeiro max-age vence; valores invalidos deixam a politica sem max-age.
      if (Number.isFinite(parsed) && policy.maxAge === null) policy.maxAge = parsed;
    }
  }

  return policy;
}

const ONE_DAY = 86_400;
const SIX_MONTHS = 15_552_000;
const ONE_YEAR = 31_536_000;

export interface HstsEvaluation {
  findings: FindingId[];
  params: Partial<Record<FindingId, Record<string, string | number>>>;
  policy: HstsPolicy | null;
}

/**
 * `httpsValue` e o header vindo da resposta HTTPS; `httpValue` o da resposta em
 * texto claro.
 *
 * Navegadores IGNORAM HSTS recebido por HTTP — contar esse header inflaria a
 * nota de um site que nao esta protegido. Por isso so o valor HTTPS pontua, e a
 * presenca isolada no HTTP vira um finding informativo proprio.
 */
export function evaluateHsts(
  httpsValue: string | null,
  httpValue: string | null,
): HstsEvaluation {
  const findings: FindingId[] = [];
  const params: HstsEvaluation['params'] = {};

  if (!httpsValue) {
    findings.push('headers.hsts.missing');
    if (httpValue) findings.push('headers.hsts.http-only');
    return { findings, params, policy: null };
  }

  const policy = parseHsts(httpsValue);

  if (policy.maxAge === null || policy.maxAge < ONE_DAY) {
    findings.push('headers.hsts.short-max-age');
    params['headers.hsts.short-max-age'] = { maxAge: policy.maxAge ?? 0 };
  } else if (policy.maxAge < SIX_MONTHS) {
    findings.push('headers.hsts.medium-max-age');
    params['headers.hsts.medium-max-age'] = { maxAge: policy.maxAge };
  } else if (policy.maxAge < ONE_YEAR) {
    findings.push('headers.hsts.medium-max-age');
    params['headers.hsts.medium-max-age'] = { maxAge: policy.maxAge };
  }

  if (!policy.includeSubDomains) findings.push('headers.hsts.no-include-subdomains');

  return { findings, params, policy };
}
