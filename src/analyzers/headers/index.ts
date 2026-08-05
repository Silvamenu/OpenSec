import type { Analyzer, AnalyzerResult, Finding, HttpProbe, ScanContext } from '@/core/types';
import { FINDING_META, type FindingId } from '@/knowledge/meta';
import { evaluateCsp } from './csp';
import { evaluateHsts, type HstsPolicy } from './hsts';

export interface HeadersData {
  present: Record<string, string>;
  missing: string[];
  hsts: HstsPolicy | null;
  redirectsToHttps: boolean | null;
  finalUrl: string;
  status: number;
}

const TRACKED_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-frame-options',
  'x-content-type-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
  'cross-origin-embedder-policy',
] as const;

const WEAK_REFERRER_POLICIES = new Set(['unsafe-url', 'no-referrer-when-downgrade', '']);

function build(
  id: FindingId,
  params?: Record<string, string | number>,
  evidence?: string,
): Finding {
  const meta = FINDING_META[id];
  return {
    id,
    severity: meta.defaultSeverity,
    weight: meta.defaultWeight,
    ...(params ? { params } : {}),
    ...(evidence ? { evidence } : {}),
  };
}

/** Detecta bloqueio por WAF/bot-protection. Um site que nos bloqueia nao e um site inseguro. */
function looksBlocked(probe: HttpProbe): boolean {
  if (probe.status === 403 && probe.headers.get('cf-mitigated')) return true;
  if (probe.status === 429) return true;
  if (probe.status === 503 && /just a moment|attention required/i.test(probe.body)) return true;
  return false;
}

export const headersAnalyzer: Analyzer<HeadersData> = {
  id: 'headers',
  category: 'headers',
  labelKey: 'analyzers.headers',
  phase: 1,
  budgetMs: 12_000,

  async run(ctx: ScanContext): Promise<AnalyzerResult<HeadersData>> {
    const startedAt = Date.now();
    const probe = await ctx.http.homepage();

    const emptyData: HeadersData = {
      present: {},
      missing: [],
      hsts: null,
      redirectsToHttps: null,
      finalUrl: probe.url,
      status: probe.status,
    };

    if (probe.error || probe.status === 0) {
      return {
        id: 'headers',
        category: 'headers',
        status: 'error',
        score: null,
        findings: [],
        data: emptyData,
        error: probe.error ?? { code: 'NO_RESPONSE', message: 'Sem resposta do servidor.' },
        durationMs: Date.now() - startedAt,
      };
    }

    if (looksBlocked(probe)) {
      return {
        id: 'headers',
        category: 'headers',
        status: 'error',
        score: null,
        findings: [build('notice.waf.blocked', { status: probe.status })],
        data: emptyData,
        error: { code: 'BLOCKED_BY_WAF', message: 'O servidor bloqueou a analise.' },
        durationMs: Date.now() - startedAt,
      };
    }

    const findings: Finding[] = [];
    const h = probe.headers;

    // --- CSP -----------------------------------------------------------------
    const cspEval = evaluateCsp(
      h.get('content-security-policy'),
      h.get('content-security-policy-report-only'),
    );
    for (const id of cspEval.findings) {
      findings.push(build(id, cspEval.params[id]));
    }

    // --- Redirect HTTP -> HTTPS ---------------------------------------------
    // `redirect: 'manual'` e essencial: precisamos ver o 301 em si, nao o
    // destino final. E precisamos do header HSTS do HTTP para o finding
    // informativo de "HSTS em texto claro nao vale nada".
    let redirectsToHttps: boolean | null = null;
    let httpHstsValue: string | null = null;
    try {
      const httpProbe = await ctx.http.get(`http://${ctx.domain}/`, { redirect: 'manual' });
      httpHstsValue = httpProbe.headers.get('strict-transport-security');

      if (httpProbe.error || httpProbe.status === 0) {
        // Sem listener HTTP: nao e falha. E ate preferivel.
        redirectsToHttps = null;
      } else if (httpProbe.status >= 300 && httpProbe.status < 400) {
        const location = httpProbe.headers.get('location') ?? '';
        const target = location ? new URL(location, `http://${ctx.domain}/`) : null;
        redirectsToHttps = target?.protocol === 'https:';
        if (!redirectsToHttps) {
          findings.push(build('headers.redirect.missing', {}, `Location: ${location}`));
        } else if (httpProbe.status === 302 || httpProbe.status === 307) {
          findings.push(build('headers.redirect.temporary', { status: httpProbe.status }));
        }
      } else if (httpProbe.status === 200) {
        redirectsToHttps = false;
        findings.push(build('headers.redirect.missing', { status: 200 }));
      }
    } catch {
      redirectsToHttps = null;
    }

    // --- HSTS ----------------------------------------------------------------
    const hstsEval = evaluateHsts(h.get('strict-transport-security'), httpHstsValue);
    for (const id of hstsEval.findings) {
      findings.push(build(id, hstsEval.params[id]));
    }

    // --- X-Frame-Options -----------------------------------------------------
    const xfo = h.get('x-frame-options');
    const cspHasFrameAncestors = (h.get('content-security-policy') ?? '').includes(
      'frame-ancestors',
    );
    if (!xfo && !cspHasFrameAncestors) {
      findings.push(build('headers.xfo.missing'));
    } else if (xfo && !/^(deny|sameorigin)$/i.test(xfo.trim())) {
      // ALLOW-FROM foi removido de todos os navegadores; usa-lo e o mesmo que
      // nao ter protecao.
      findings.push(build('headers.xfo.invalid', { value: xfo }, xfo));
    }

    // --- Demais cabecalhos ---------------------------------------------------
    if (!h.get('x-content-type-options')?.toLowerCase().includes('nosniff')) {
      findings.push(build('headers.nosniff.missing'));
    }

    const referrer = h.get('referrer-policy');
    if (!referrer) {
      findings.push(build('headers.referrer-policy.missing'));
    } else if (
      referrer
        .split(',')
        .map((v) => v.trim().toLowerCase())
        .every((v) => WEAK_REFERRER_POLICIES.has(v))
    ) {
      findings.push(build('headers.referrer-policy.weak', { value: referrer }, referrer));
    }

    if (!h.get('permissions-policy')) findings.push(build('headers.permissions-policy.missing'));
    if (!h.get('cross-origin-opener-policy')) findings.push(build('headers.coop.missing'));
    if (!h.get('cross-origin-embedder-policy')) findings.push(build('headers.coep.missing'));

    // --- Exposicao de versao -------------------------------------------------
    const server = h.get('server');
    if (server && /\d+\.\d+/.test(server)) {
      findings.push(build('headers.disclosure.server-version', { value: server }, server));
    }
    const poweredBy = h.get('x-powered-by');
    if (poweredBy) {
      findings.push(build('headers.disclosure.powered-by', { value: poweredBy }, poweredBy));
    }

    // --- Consolidacao --------------------------------------------------------
    const present: Record<string, string> = {};
    const missing: string[] = [];
    for (const name of TRACKED_HEADERS) {
      const value = h.get(name);
      if (value) present[name] = value;
      else missing.push(name);
    }

    const deduction = findings.reduce((sum, f) => sum + f.weight, 0);
    const score = Math.max(0, Math.min(100, 100 - deduction));

    return {
      id: 'headers',
      category: 'headers',
      status: score >= 90 ? 'ok' : score >= 60 ? 'warn' : 'fail',
      score,
      findings,
      data: {
        present,
        missing,
        hsts: hstsEval.policy,
        redirectsToHttps,
        finalUrl: probe.url,
        status: probe.status,
      },
      durationMs: Date.now() - startedAt,
    };
  },
};
