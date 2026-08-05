import type { FindingId } from '@/knowledge/meta';

/**
 * O contrato central do OpenSec.
 *
 * Regra que sustenta todo o resto: analisadores NUNCA produzem texto para o
 * usuario. Eles emitem um `findingId` estavel mais parametros tipados, e toda a
 * prosa vive no catalogo por idioma (src/knowledge/copy/*). Isso torna o
 * bilinguismo uma troca de dados, permite testar deteccao sem assertar strings,
 * e faz com que um relatorio salvo em portugues possa ser re-renderizado em
 * ingles — porque o que persiste sao IDs e parametros, nao texto.
 */

export const CATEGORIES = [
  'general',
  'tls',
  'certificate',
  'headers',
  'cookies',
  'dns',
  'email',
  'tech',
  'exposure',
  'leaks',
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type Effort = 'trivial' | 'easy' | 'moderate' | 'involved';

/**
 * 'na'    = genuinamente nao aplicavel (ex.: site sem cookies)
 * 'error' = nao conseguimos medir (WAF bloqueou, timeout, DNS falhou)
 *
 * Ambos saem da media ponderada. Nunca viram 0 silenciosamente: um site que nos
 * bloqueia nao e um site inseguro.
 */
export type AnalyzerStatus = 'ok' | 'warn' | 'fail' | 'na' | 'error';

export interface Finding {
  /** Chave estavel no catalogo. Tipada: um typo vira erro de compilacao. */
  id: FindingId;
  severity: Severity;
  /** Pontos descontados da nota 0-100 desta categoria. */
  weight: number;
  /** Interpolados na copia localizada via {{chave}}. */
  params?: Record<string, string | number>;
  /**
   * Valor observado, exibido na secao de evidencias. Deve estar redigido para
   * qualquer coisa que possa conter segredo — ver exposure/index.ts.
   */
  evidence?: string;
}

export interface AnalyzerResult<TData = unknown> {
  id: string;
  category: Category;
  status: AnalyzerStatus;
  /** 0-100. Null quando status e 'na' ou 'error'. */
  score: number | null;
  findings: Finding[];
  /** Observacoes estruturadas, renderizadas nos detalhes e persistidas como JSON. */
  data: TData;
  error?: { code: string; message: string };
  durationMs: number;
}

export interface Analyzer<TData = unknown> {
  readonly id: string;
  readonly category: Category;
  /** Chave i18n do rotulo exibido no progresso — nao texto. */
  readonly labelKey: string;
  /** Fase 0 roda primeiro; fase 1 pode ler resultados da fase 0 via ctx.results. */
  readonly phase: 0 | 1;
  /** Fatia do orcamento de tempo do scan, em ms. */
  readonly budgetMs: number;
  run(ctx: ScanContext): Promise<AnalyzerResult<TData>>;
}

/* -------------------------------------------------------------------------- */
/* Rede                                                                        */
/* -------------------------------------------------------------------------- */

export interface RedirectHop {
  url: string;
  status: number;
  location: string;
}

export interface HttpProbe {
  /** URL final, apos redirects. */
  url: string;
  requestedUrl: string;
  status: number;
  headers: Headers;
  /**
   * Vem de headers.getSetCookie(). Nunca use headers.get('set-cookie'): ele
   * funde varios cookies numa string separada por virgula, e `Expires=Wed, 09
   * Jun 2027` contem virgula — o split e irrecuperavel.
   */
  setCookies: string[];
  /** Vazio em HEAD. Truncado em config.maxBodyBytes. */
  body: string;
  bodyBytes: number;
  truncated: boolean;
  redirectChain: RedirectHop[];
  remoteAddress?: string;
  alpnProtocol?: string;
  timing: { totalMs: number };
  error?: { code: string; message: string };
}

export interface FetchOpts {
  redirect?: 'follow' | 'manual';
  headers?: Record<string, string>;
  /** Usado nas sondas de backup: baixa so o inicio do arquivo. */
  rangeBytes?: number;
  timeoutMs?: number;
}

/** Baseline de "pagina inexistente", para nao acreditar em soft-404. */
export interface SoftNotFoundBaseline {
  status: number;
  contentType: string | null;
  bodyBytes: number;
  bodyHash: string;
  /** True quando o site responde 200 para qualquer caminho (SPA catch-all). */
  catchAll: boolean;
}

export interface HttpFetcher {
  get(url: string, opts?: FetchOpts): Promise<HttpProbe>;
  head(url: string, opts?: FetchOpts): Promise<HttpProbe>;
  /** Homepage https, buscada no maximo uma vez por scan e compartilhada. */
  homepage(): Promise<HttpProbe>;
  notFoundBaseline(): Promise<SoftNotFoundBaseline>;
  readonly requestsUsed: number;
}

export interface MxRecord {
  exchange: string;
  priority: number;
}
export interface CaaRecord {
  critical: number;
  issue?: string;
  issuewild?: string;
  iodef?: string;
}

/**
 * ENODATA (tipo de registro ausente) e ENOTFOUND (dominio inexistente)
 * significam coisas muito diferentes no relatorio. Nunca colapsar em [].
 */
export type DnsAnswer<T> =
  | { kind: 'ok'; records: T[] }
  | { kind: 'nodata' }
  | { kind: 'nxdomain' }
  | { kind: 'error'; code: string };

export interface DnsResolver {
  a(name: string): Promise<DnsAnswer<string>>;
  aaaa(name: string): Promise<DnsAnswer<string>>;
  mx(name: string): Promise<DnsAnswer<MxRecord>>;
  /** Segmentos de 255 bytes ja concatenados por registro. */
  txt(name: string): Promise<DnsAnswer<string>>;
  ns(name: string): Promise<DnsAnswer<string>>;
  cname(name: string): Promise<DnsAnswer<string>>;
  caa(name: string): Promise<DnsAnswer<CaaRecord>>;
  readonly queriesUsed: number;
}

export type ProtocolSupport = 'supported' | 'unsupported' | 'untested' | 'error';
export type TlsVersion = 'TLSv1' | 'TLSv1.1' | 'TLSv1.2' | 'TLSv1.3';

export interface TlsVersionResult {
  version: TlsVersion;
  support: ProtocolSupport;
  cipher?: string;
  detail?: string;
}

export interface CertificateInfo {
  subjectCN: string | null;
  issuerCN: string | null;
  subjectAltNames: string[];
  validFrom: string;
  validTo: string;
  daysUntilExpiry: number;
  serialNumber: string;
  chainLength: number;
  authorized: boolean;
  authorizationError: string | null;
  /** Node nao expoe isto em lugar nenhum — extraido com @peculiar/x509. */
  signatureAlgorithm: string | null;
  hashAlgorithm: string | null;
  keyType: string | null;
  keyBits: number | null;
  selfSigned: boolean;
}

export interface TlsProber {
  probeVersions(): Promise<TlsVersionResult[]>;
  certificate(): Promise<CertificateInfo | null>;
}

/* -------------------------------------------------------------------------- */
/* Contexto                                                                    */
/* -------------------------------------------------------------------------- */

export interface ScanConfig {
  maxRedirects: number;
  requestTimeoutMs: number;
  totalScanMs: number;
  maxBodyBytes: number;
  maxRequestsPerScan: number;
  maxDnsQueriesPerScan: number;
  concurrency: number;
  userAgent: string;
  dnsServers: string[] | null;
}

export interface Deadline {
  /** Ms restantes ate o fim do scan. */
  remaining(): number;
  expired(): boolean;
  /** Signal que aborta no menor entre `ms` e o restante do deadline. */
  signalFor(ms: number): AbortSignal;
}

export interface ScanContext {
  /** Punycode ASCII, minusculo, sem ponto final, sem porta. */
  readonly domain: string;
  /** eTLD+1 correto via Public Suffix List (`empresa.com.br`, nao `com.br`). */
  readonly registrableDomain: string;
  /** Entrada original, para exibicao (pode ser Unicode). */
  readonly inputDomain: string;

  readonly http: HttpFetcher;
  readonly dns: DnsResolver;
  readonly tls: TlsProber;

  readonly signal: AbortSignal;
  readonly deadline: Deadline;
  /** Fase 1 le resultados da fase 0 aqui, indexados por id do analisador. */
  readonly results: ReadonlyMap<string, AnalyzerResult>;
  readonly config: ScanConfig;
}

/* -------------------------------------------------------------------------- */
/* Relatorio                                                                   */
/* -------------------------------------------------------------------------- */

export interface CategoryScore {
  category: Category;
  status: AnalyzerStatus;
  score: number | null;
  weight: number;
  stars: number;
}

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface ScanReport {
  scanId: string;
  domain: string;
  displayDomain: string;
  registrableDomain: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  /** Null quando nada pode ser medido. */
  overallScore: number | null;
  grade: Grade | null;
  categories: CategoryScore[];
  results: AnalyzerResult[];
  recommendations: Finding[];
  /** Versao do motor de scoring: sem isto, diffs futuros mostram regressoes fantasma. */
  engineVersion: string;
  /** Avisos globais (CDN detectada, catch-all, WAF bloqueando). */
  notices: Finding[];
}
