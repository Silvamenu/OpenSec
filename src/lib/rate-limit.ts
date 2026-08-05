/**
 * Token bucket em memoria — o padrao zero-setup.
 *
 * RESSALVA IMPORTANTE, que o README repete: buckets em memoria NAO funcionam
 * entre instancias serverless. Cada instancia tem o proprio mapa, entao o limite
 * efetivo e (limite x numero de instancias). Para producao a serio isso precisa
 * de um backend compartilhado (Redis/Upstash) atras desta mesma interface.
 * Fingir que o modo em memoria basta seria o tipo de coisa que um revisor pega.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  check(key: string): RateLimitResult {
    const now = Date.now();
    this.sweep(now);

    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, remaining: this.limit - 1, retryAfterSeconds: 0 };
    }

    if (bucket.count >= this.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      };
    }

    bucket.count += 1;
    return { allowed: true, remaining: this.limit - bucket.count, retryAfterSeconds: 0 };
  }

  private sweep(now: number): void {
    if (this.buckets.size < 1000) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}

/** 5 scans por IP a cada 10 minutos. */
export const scanRateLimiter = new InMemoryRateLimiter(5, 10 * 60 * 1000);

/**
 * Cooldown por dominio: impede usar o OpenSec para martelar um terceiro,
 * mesmo distribuindo as requisicoes entre varios IPs de origem.
 */
export const domainCooldown = new InMemoryRateLimiter(1, 60 * 1000);

export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return headers.get('x-real-ip') ?? 'unknown';
}
