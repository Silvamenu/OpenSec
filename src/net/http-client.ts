import dns from 'node:dns';
import { createHash } from 'node:crypto';
import { Agent, fetch as undiciFetch, type Dispatcher } from 'undici';
import type {
  FetchOpts,
  HttpFetcher,
  HttpProbe,
  RedirectHop,
  ScanConfig,
  SoftNotFoundBaseline,
} from '@/core/types';
import { RequestBudgetExceededError } from '@/core/errors';
import { BlockedTargetError, isForbiddenIp } from './guard';

/**
 * O UNICO ponto do codigo autorizado a abrir socket HTTP de saida.
 * O ESLint proibe importar undici/node:net/fetch fora de src/net/.
 *
 * ===================== SSRF SEM JANELA TOCTOU =====================
 * A abordagem ingenua — resolver o hostname, checar o IP, e entao chamar
 * fetch(url) — e derrotada por DNS rebinding, porque o fetch RE-RESOLVE o nome
 * e pode receber outro IP na segunda consulta.
 *
 * Aqui o Agent do undici recebe um hook `lookup`: o endereco que ele devolve E
 * o endereco que net.connect usa. Nao existe segunda resolucao. E como o hook
 * roda por conexao, ele tambem valida CADA SALTO DE REDIRECT.
 *
 * Detalhe que quebra tudo silenciosamente se esquecido: e preciso chamar o
 * `fetch` importado do pacote undici. O fetch global do Node usa a propria
 * instancia embutida de undici e ignoraria este Agent por completo.
 * ==================================================================
 */

function createGuardedAgent(config: ScanConfig): Agent {
  return new Agent({
    connect: {
      lookup(hostname, options, callback) {
        dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
          if (err) {
            callback(err, '', 0);
            return;
          }
          const safe = addresses.filter((a) => !isForbiddenIp(a.address));
          if (safe.length === 0) {
            callback(new BlockedTargetError(hostname), '', 0);
            return;
          }
          const chosen = safe[0]!;
          if (options.all) {
            callback(null, safe);
            return;
          }
          callback(null, chosen.address, chosen.family);
        });
      },
      timeout: 5_000,
    },
    connections: config.concurrency,
    headersTimeout: config.requestTimeoutMs,
    bodyTimeout: config.requestTimeoutMs,
  });
}

/** Le o corpo contando bytes. Nao confiamos no content-length declarado. */
async function readCappedBody(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
): Promise<{ text: string; bytes: number; truncated: boolean }> {
  if (!body) return { text: '', bytes: 0, truncated: false };

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  let truncated = false;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        chunks.push(value.slice(0, Math.max(0, value.byteLength - (bytes - maxBytes))));
        truncated = true;
        break;
      }
      chunks.push(value);
    }
  } catch {
    truncated = true;
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(merged), bytes, truncated };
}

function cacheKey(method: string, url: string, redirect: string): string {
  return `${method} ${url} ${redirect}`;
}

export class SafeHttpClient implements HttpFetcher {
  private readonly agent: Agent;
  private readonly cache = new Map<string, Promise<HttpProbe>>();
  private count = 0;
  private homepagePromise: Promise<HttpProbe> | null = null;
  private baselinePromise: Promise<SoftNotFoundBaseline> | null = null;

  constructor(
    private readonly domain: string,
    private readonly config: ScanConfig,
    private readonly signal: AbortSignal,
  ) {
    this.agent = createGuardedAgent(config);
  }

  get requestsUsed(): number {
    return this.count;
  }

  async close(): Promise<void> {
    await this.agent.close().catch(() => undefined);
  }

  get(url: string, opts: FetchOpts = {}): Promise<HttpProbe> {
    return this.request('GET', url, opts);
  }

  head(url: string, opts: FetchOpts = {}): Promise<HttpProbe> {
    return this.request('HEAD', url, opts);
  }

  homepage(): Promise<HttpProbe> {
    // A homepage e buscada UMA vez por scan e compartilhada entre analisadores.
    // E toda a razao de existir deste cache: sem ele, cada modulo refaria o
    // mesmo GET e o site levaria 8 requisicoes identicas.
    this.homepagePromise ??= this.get(`https://${this.domain}/`);
    return this.homepagePromise;
  }

  notFoundBaseline(): Promise<SoftNotFoundBaseline> {
    this.baselinePromise ??= this.computeBaseline();
    return this.baselinePromise;
  }

  private async computeBaseline(): Promise<SoftNotFoundBaseline> {
    const probe = await this.get(
      `https://${this.domain}/opensec-probe-${createHash('sha1')
        .update(this.domain)
        .digest('hex')
        .slice(0, 16)}`,
    );
    return {
      status: probe.status,
      contentType: probe.headers.get('content-type'),
      bodyBytes: probe.bodyBytes,
      bodyHash: createHash('sha256').update(probe.body).digest('hex'),
      catchAll: probe.status === 200,
    };
  }

  private request(method: 'GET' | 'HEAD', url: string, opts: FetchOpts): Promise<HttpProbe> {
    const key = cacheKey(method, url, opts.redirect ?? 'follow');
    const cached = this.cache.get(key);
    if (cached) return cached;

    const promise = this.execute(method, url, opts);
    this.cache.set(key, promise);
    return promise;
  }

  private async execute(
    method: 'GET' | 'HEAD',
    url: string,
    opts: FetchOpts,
  ): Promise<HttpProbe> {
    const startedAt = Date.now();
    const requestedUrl = url;
    const redirectChain: RedirectHop[] = [];
    const follow = (opts.redirect ?? 'follow') === 'follow';

    let currentUrl = url;

    for (let hop = 0; ; hop++) {
      if (this.count >= this.config.maxRequestsPerScan) {
        throw new RequestBudgetExceededError(this.config.maxRequestsPerScan);
      }
      this.count += 1;

      const headers: Record<string, string> = {
        'user-agent': this.config.userAgent,
        accept: '*/*',
        'accept-encoding': 'gzip, deflate',
        'accept-language': 'pt-BR,pt;q=0.9,en;q=0.8',
        ...opts.headers,
      };
      if (opts.rangeBytes) headers['range'] = `bytes=0-${opts.rangeBytes - 1}`;

      const timeout = AbortSignal.timeout(opts.timeoutMs ?? this.config.requestTimeoutMs);
      const signal = AbortSignal.any([this.signal, timeout]);

      try {
        const res = await undiciFetch(currentUrl, {
          method,
          headers,
          redirect: 'manual',
          signal,
          dispatcher: this.agent as unknown as Dispatcher,
        });

        const status = res.status;
        const location = res.headers.get('location');
        const isRedirect = status >= 300 && status < 400 && location !== null;

        if (isRedirect && follow) {
          if (hop >= this.config.maxRedirects) {
            await res.body?.cancel().catch(() => undefined);
            return {
              url: currentUrl,
              requestedUrl,
              status,
              headers: res.headers as unknown as Headers,
              setCookies: res.headers.getSetCookie(),
              body: '',
              bodyBytes: 0,
              truncated: false,
              redirectChain,
              timing: { totalMs: Date.now() - startedAt },
              error: { code: 'TOO_MANY_REDIRECTS', message: 'Excesso de redirecionamentos.' },
            };
          }
          redirectChain.push({ url: currentUrl, status, location });
          await res.body?.cancel().catch(() => undefined);
          currentUrl = new URL(location, currentUrl).toString();
          continue;
        }

        const { text, bytes, truncated } =
          method === 'HEAD'
            ? { text: '', bytes: 0, truncated: false }
            : await readCappedBody(
                res.body as ReadableStream<Uint8Array> | null,
                this.config.maxBodyBytes,
              );

        return {
          url: currentUrl,
          requestedUrl,
          status,
          headers: res.headers as unknown as Headers,
          setCookies: res.headers.getSetCookie(),
          body: text,
          bodyBytes: bytes,
          truncated,
          redirectChain,
          timing: { totalMs: Date.now() - startedAt },
        };
      } catch (err) {
        const cause = (err as { cause?: NodeJS.ErrnoException }).cause;
        const code =
          err instanceof BlockedTargetError
            ? 'BLOCKED_TARGET'
            : (cause?.code ?? (err as NodeJS.ErrnoException).code ?? 'FETCH_FAILED');

        return {
          url: currentUrl,
          requestedUrl,
          status: 0,
          headers: new Headers(),
          setCookies: [],
          body: '',
          bodyBytes: 0,
          truncated: false,
          redirectChain,
          timing: { totalMs: Date.now() - startedAt },
          error: { code, message: err instanceof Error ? err.message : String(err) },
        };
      }
    }
  }
}
