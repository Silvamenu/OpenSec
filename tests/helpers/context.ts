import type {
  AnalyzerResult,
  CertificateInfo,
  DnsAnswer,
  HttpProbe,
  ScanConfig,
  ScanContext,
  SoftNotFoundBaseline,
  TlsVersionResult,
} from '@/core/types';

/**
 * Contexto falso para testes de analisador.
 *
 * Este helper e o retorno do contrato de argumento unico: como `run()` recebe
 * apenas o ScanContext, um teste de analisador roda sem abrir socket algum —
 * sem rede, sem DNS, sem TLS, sem interceptar HTTP.
 */

export const TEST_CONFIG: ScanConfig = {
  maxRedirects: 5,
  requestTimeoutMs: 1_000,
  totalScanMs: 5_000,
  maxBodyBytes: 4096,
  maxRequestsPerScan: 40,
  maxDnsQueriesPerScan: 80,
  concurrency: 4,
  userAgent: 'OpenSec-Test/0.1',
  dnsServers: null,
};

export function makeProbe(
  overrides: Omit<Partial<HttpProbe>, 'headers'> & { headers?: Record<string, string> } = {},
): HttpProbe {
  const headers = new Headers(overrides.headers ?? {});
  return {
    url: 'https://exemplo.test/',
    requestedUrl: 'https://exemplo.test/',
    status: 200,
    body: '',
    bodyBytes: 0,
    truncated: false,
    redirectChain: [],
    timing: { totalMs: 10 },
    ...overrides,
    headers,
    setCookies: overrides.setCookies ?? headers.getSetCookie(),
  };
}

export interface FakeContextOptions {
  domain?: string;
  homepage?: HttpProbe;
  /** Respostas por URL, para chamadas diretas a ctx.http.get(). */
  responses?: Record<string, HttpProbe>;
  baseline?: SoftNotFoundBaseline;
  dnsAnswers?: Record<string, DnsAnswer<never>>;
  tlsVersions?: TlsVersionResult[];
  certificate?: CertificateInfo | null;
  results?: Map<string, AnalyzerResult>;
}

export function fakeContext(options: FakeContextOptions = {}): ScanContext {
  const domain = options.domain ?? 'exemplo.test';
  const homepage = options.homepage ?? makeProbe();
  const responses = options.responses ?? {};

  const notFound = makeProbe({ status: 404 });
  const get = (url: string): Promise<HttpProbe> =>
    Promise.resolve(responses[url] ?? (url === `https://${domain}/` ? homepage : notFound));

  return {
    domain,
    registrableDomain: domain,
    inputDomain: domain,
    config: TEST_CONFIG,
    signal: new AbortController().signal,
    results: options.results ?? new Map(),
    deadline: {
      remaining: () => 5_000,
      expired: () => false,
      signalFor: () => new AbortController().signal,
    },
    http: {
      get,
      head: get,
      homepage: () => Promise.resolve(homepage),
      notFoundBaseline: () =>
        Promise.resolve(
          options.baseline ?? {
            status: 404,
            contentType: 'text/html',
            bodyBytes: 0,
            bodyHash: 'x',
            catchAll: false,
          },
        ),
      requestsUsed: 0,
    },
    dns: {
      a: (name) => Promise.resolve(options.dnsAnswers?.[`A ${name}`] ?? { kind: 'nodata' }),
      aaaa: (name) => Promise.resolve(options.dnsAnswers?.[`AAAA ${name}`] ?? { kind: 'nodata' }),
      mx: (name) => Promise.resolve(options.dnsAnswers?.[`MX ${name}`] ?? { kind: 'nodata' }),
      txt: (name) => Promise.resolve(options.dnsAnswers?.[`TXT ${name}`] ?? { kind: 'nodata' }),
      ns: (name) => Promise.resolve(options.dnsAnswers?.[`NS ${name}`] ?? { kind: 'nodata' }),
      cname: (name) => Promise.resolve(options.dnsAnswers?.[`CNAME ${name}`] ?? { kind: 'nodata' }),
      caa: (name) => Promise.resolve(options.dnsAnswers?.[`CAA ${name}`] ?? { kind: 'nodata' }),
      queriesUsed: 0,
    },
    tls: {
      probeVersions: () => Promise.resolve(options.tlsVersions ?? []),
      certificate: () => Promise.resolve(options.certificate ?? null),
    },
  };
}

export function makeCertificate(overrides: Partial<CertificateInfo> = {}): CertificateInfo {
  return {
    subjectCN: 'exemplo.test',
    issuerCN: "Let's Encrypt R3",
    subjectAltNames: ['exemplo.test', 'www.exemplo.test'],
    validFrom: new Date(Date.now() - 30 * 86_400_000).toUTCString(),
    validTo: new Date(Date.now() + 60 * 86_400_000).toUTCString(),
    daysUntilExpiry: 60,
    serialNumber: 'AB12',
    chainLength: 3,
    authorized: true,
    authorizationError: null,
    signatureAlgorithm: 'RSA',
    hashAlgorithm: 'SHA-256',
    keyType: 'RSA',
    keyBits: 2048,
    selfSigned: false,
    ...overrides,
  };
}
