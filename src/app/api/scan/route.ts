import { runScan } from '@/core/orchestrator';
import { loadScanConfig } from '@/core/config';
import { InvalidDomainError, normaliseDomain } from '@/lib/domain';
import { clientIpFrom, domainCooldown, scanRateLimiter } from '@/lib/rate-limit';
import { scanRequestSchema } from '@/schemas/scan-request';
import type { ScanEvent } from '@/schemas/scan-event';
import { errorCodeOf, errorMessageOf } from '@/core/errors';
import { getScanStore } from '@/store';

// Obrigatorio: os analisadores usam node:tls e node:dns, que nao existem no
// runtime Edge.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const HEARTBEAT_MS = 5_000;

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

export async function POST(req: Request): Promise<Response> {
  // ================== TODA VALIDACAO ACONTECE AQUI ==================
  // Depois do primeiro enqueue o status code ja foi enviado e nao pode mais
  // mudar. Entao 400 e 429 tem de ser decididos antes de abrir o stream.
  // ==================================================================
  const parsed = scanRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return json({ error: 'invalid_request', issues: z_issues(parsed.error) }, 400);
  }

  let domain;
  try {
    domain = normaliseDomain(parsed.data.domain);
  } catch (err) {
    if (err instanceof InvalidDomainError) {
      return json({ error: 'invalid_domain', reason: err.reason, message: err.message }, 400);
    }
    return json({ error: 'invalid_domain', reason: 'unknown' }, 400);
  }

  const ip = clientIpFrom(req.headers);
  const rate = scanRateLimiter.check(ip);
  if (!rate.allowed) {
    return json({ error: 'rate_limited', retryAfter: rate.retryAfterSeconds }, 429, {
      'retry-after': String(rate.retryAfterSeconds),
    });
  }

  const cooldown = domainCooldown.check(domain.ascii);
  if (!cooldown.allowed) {
    return json({ error: 'domain_cooldown', retryAfter: cooldown.retryAfterSeconds }, 429, {
      'retry-after': String(cooldown.retryAfterSeconds),
    });
  }

  const config = loadScanConfig();
  const abort = new AbortController();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: ScanEvent): void => {
        if (closed) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      // Proxies (e a propria Vercel) fecham streams ociosos. Uma fase de DNS
      // lenta pode passar de 10s em silencio.
      const heartbeat = setInterval(() => send({ type: 'heartbeat', t: Date.now() }), HEARTBEAT_MS);

      try {
        for await (const event of runScan(domain, config, abort.signal)) {
          send(event);
          if (event.type === 'summary') {
            await getScanStore().save(event.report as never);
          }
        }
      } catch (err) {
        // Erros DENTRO do scan nunca viram 5xx: um dominio que nao resolve e um
        // resultado legitimo, nao uma falha do servidor.
        send({
          type: 'error',
          code: errorCodeOf(err),
          message: errorMessageOf(err),
          fatal: true,
        });
      } finally {
        clearInterval(heartbeat);
        closed = true;
        controller.close();
      }
    },
    cancel() {
      // O usuario saiu da pagina: para de escanear em vez de continuar gastando
      // requisicoes contra o alvo.
      abort.abort();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      // Derrota o buffering do nginx quando auto-hospedado; sem isto o stream
      // chega todo de uma vez no fim.
      'x-accel-buffering': 'no',
    },
  });
}

function z_issues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string[] {
  return error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
}
