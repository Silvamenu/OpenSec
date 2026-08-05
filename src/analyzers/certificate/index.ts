import type {
  Analyzer,
  AnalyzerResult,
  CertificateInfo,
  Finding,
  ScanContext,
} from '@/core/types';
import { FINDING_META } from '@/knowledge/meta';

export interface CertificateData {
  certificate: CertificateInfo | null;
}

function findingFor(
  id: keyof typeof FINDING_META,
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

/** Casa um hostname contra um SAN, incluindo curinga de um nivel (*.exemplo.com). */
export function matchesSan(hostname: string, san: string): boolean {
  const host = hostname.toLowerCase();
  const pattern = san.toLowerCase();
  if (pattern === host) return true;
  if (!pattern.startsWith('*.')) return false;

  const suffix = pattern.slice(1); // ".exemplo.com"
  if (!host.endsWith(suffix)) return false;
  // O curinga cobre exatamente um rotulo: *.exemplo.com nao cobre a.b.exemplo.com
  const remainder = host.slice(0, host.length - suffix.length);
  return remainder.length > 0 && !remainder.includes('.');
}

export const certificateAnalyzer: Analyzer<CertificateData> = {
  id: 'certificate',
  category: 'certificate',
  labelKey: 'analyzers.certificate',
  phase: 0,
  budgetMs: 12_000,

  async run(ctx: ScanContext): Promise<AnalyzerResult<CertificateData>> {
    const startedAt = Date.now();
    const certificate = await ctx.tls.certificate();

    if (!certificate) {
      return {
        id: 'certificate',
        category: 'certificate',
        status: 'error',
        score: null,
        findings: [],
        data: { certificate: null },
        error: {
          code: 'NO_CERTIFICATE',
          message: 'Nao foi possivel obter o certificado do servidor.',
        },
        durationMs: Date.now() - startedAt,
      };
    }

    const findings: Finding[] = [];
    const { daysUntilExpiry, authorizationError, selfSigned, chainLength } = certificate;

    if (daysUntilExpiry < 0) {
      findings.push(findingFor('certificate.expired', { days: Math.abs(daysUntilExpiry) }));
    } else if (daysUntilExpiry < 15) {
      findings.push(findingFor('certificate.expiring-critical', { days: daysUntilExpiry }));
    } else if (daysUntilExpiry < 30) {
      findings.push(findingFor('certificate.expiring-soon', { days: daysUntilExpiry }));
    }

    if (selfSigned || authorizationError === 'DEPTH_ZERO_SELF_SIGNED_CERT') {
      findings.push(findingFor('certificate.self-signed'));
    } else if (
      authorizationError === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      authorizationError === 'SELF_SIGNED_CERT_IN_CHAIN'
    ) {
      findings.push(
        findingFor('certificate.chain-incomplete', { chainLength }, authorizationError),
      );
    }

    const sans = certificate.subjectAltNames;
    const hostMatches =
      sans.length === 0
        ? certificate.subjectCN
          ? matchesSan(ctx.domain, certificate.subjectCN)
          : false
        : sans.some((san) => matchesSan(ctx.domain, san));

    if (!hostMatches) {
      findings.push(
        findingFor(
          'certificate.hostname-mismatch',
          { domain: ctx.domain },
          sans.slice(0, 5).join(', '),
        ),
      );
    }

    const hash = certificate.hashAlgorithm?.toUpperCase() ?? '';
    if (hash.includes('SHA-1') || hash === 'SHA1') {
      findings.push(findingFor('certificate.weak-signature', { algorithm: hash }));
    }

    if (certificate.keyType === 'RSA' && certificate.keyBits !== null && certificate.keyBits < 2048) {
      findings.push(findingFor('certificate.weak-key', { bits: certificate.keyBits }));
    }

    const validFrom = new Date(certificate.validFrom).getTime();
    const validTo = new Date(certificate.validTo).getTime();
    const validityDays = Math.round((validTo - validFrom) / 86_400_000);
    if (Number.isFinite(validityDays) && validityDays > 398) {
      findings.push(findingFor('certificate.long-validity', { days: validityDays }));
    }

    const deduction = findings.reduce((sum, f) => sum + f.weight, 0);
    const score = Math.max(0, Math.min(100, 100 - deduction));

    return {
      id: 'certificate',
      category: 'certificate',
      status: score >= 90 ? 'ok' : score >= 60 ? 'warn' : 'fail',
      score,
      findings,
      data: { certificate },
      durationMs: Date.now() - startedAt,
    };
  },
};
