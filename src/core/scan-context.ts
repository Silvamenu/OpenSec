import type {
  AnalyzerResult,
  CertificateInfo,
  ScanConfig,
  ScanContext,
  TlsProber,
  TlsVersionResult,
} from './types';
import { createDeadline } from './deadline';
import { CachingResolver } from '@/net/resolver';
import { SafeHttpClient } from '@/net/http-client';
import { fetchCertificate, probeTlsVersions } from '@/net/tls-probe';
import { TargetUnreachableError } from './errors';
import type { NormalisedDomain } from '@/lib/domain';

/**
 * Monta o ScanContext: a superficie unica, cacheada e protegida que os
 * analisadores recebem. Como `run()` toma exatamente um argumento e esse
 * argumento e inteiramente mockavel, um teste de analisador nao abre socket.
 */

/** Sonda TLS com memoizacao: 4 versoes + certificado usam o mesmo IP resolvido. */
class MemoisedTlsProber implements TlsProber {
  private versionsPromise: Promise<TlsVersionResult[]> | null = null;
  private certPromise: Promise<CertificateInfo | null> | null = null;

  constructor(
    private readonly host: string,
    private readonly resolveIp: () => Promise<string>,
    private readonly timeoutMs: number,
    private readonly signal: AbortSignal,
  ) {}

  probeVersions(): Promise<TlsVersionResult[]> {
    this.versionsPromise ??= this.resolveIp().then((ip) =>
      probeTlsVersions({ host: this.host, ip, timeoutMs: this.timeoutMs, signal: this.signal }),
    );
    return this.versionsPromise;
  }

  certificate(): Promise<CertificateInfo | null> {
    this.certPromise ??= this.resolveIp().then((ip) =>
      fetchCertificate({ host: this.host, ip, timeoutMs: this.timeoutMs, signal: this.signal }),
    );
    return this.certPromise;
  }
}

export interface ScanContextHandle {
  ctx: ScanContext;
  results: Map<string, AnalyzerResult>;
  dispose(): Promise<void>;
}

export function createScanContext(
  domain: NormalisedDomain,
  config: ScanConfig,
  signal: AbortSignal,
): ScanContextHandle {
  const dns = new CachingResolver(config);
  const http = new SafeHttpClient(domain.ascii, config, signal);
  const deadline = createDeadline(config.totalScanMs, signal);
  const results = new Map<string, AnalyzerResult>();

  let ipPromise: Promise<string> | null = null;
  const resolveIp = (): Promise<string> => {
    ipPromise ??= (async () => {
      const answer = await dns.a(domain.ascii);
      if (answer.kind !== 'ok' || !answer.records[0]) {
        throw new TargetUnreachableError(`sem registro A para ${domain.ascii}`);
      }
      return answer.records[0];
    })();
    return ipPromise;
  };

  const tls = new MemoisedTlsProber(
    domain.ascii,
    resolveIp,
    Math.min(config.requestTimeoutMs, 10_000),
    signal,
  );

  const ctx: ScanContext = {
    domain: domain.ascii,
    registrableDomain: domain.registrable,
    inputDomain: domain.display,
    http,
    dns,
    tls,
    signal,
    deadline,
    results,
    config,
  };

  return {
    ctx,
    results,
    async dispose() {
      dns.cancel();
      await http.close();
    },
  };
}
