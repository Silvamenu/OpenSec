import { Resolver } from 'node:dns/promises';
import type { CaaRecord, DnsAnswer, DnsResolver, MxRecord, ScanConfig } from '@/core/types';
import { DnsBudgetExceededError } from '@/core/errors';

/**
 * Resolver DNS com cache por scan e orcamento de consultas.
 *
 * Duas decisoes que importam:
 *
 * 1. Resolver explicito com timeout proprio, em vez do resolver padrao do
 *    processo. Sem isso herdariamos os timeouts do /etc/resolv.conf do host, que
 *    variam por ambiente de deploy e tornam o scan irreprodutivel.
 *
 * 2. ENODATA e ENOTFOUND NAO sao colapsados em lista vazia. "este dominio nao
 *    tem registro MX" e "este dominio nao existe" levam a relatorios
 *    completamente diferentes, e a UI precisa distinguir os dois.
 */

type NodeDnsError = NodeJS.ErrnoException;

function classify<T>(err: unknown): DnsAnswer<T> {
  const code = (err as NodeDnsError).code ?? '';
  if (code === 'ENODATA') return { kind: 'nodata' };
  if (code === 'ENOTFOUND' || code === 'NXDOMAIN') return { kind: 'nxdomain' };
  return { kind: 'error', code: code || 'DNS_ERROR' };
}

export class CachingResolver implements DnsResolver {
  private readonly resolver: Resolver;
  private readonly cache = new Map<string, Promise<DnsAnswer<unknown>>>();
  private count = 0;

  constructor(private readonly config: ScanConfig) {
    this.resolver = new Resolver({ timeout: 3_000, tries: 2 });
    if (config.dnsServers && config.dnsServers.length > 0) {
      this.resolver.setServers(config.dnsServers);
    }
  }

  get queriesUsed(): number {
    return this.count;
  }

  cancel(): void {
    this.resolver.cancel();
  }

  private query<T>(type: string, name: string, run: () => Promise<T[]>): Promise<DnsAnswer<T>> {
    const key = `${type} ${name}`;
    const cached = this.cache.get(key);
    if (cached) return cached as Promise<DnsAnswer<T>>;

    const promise = (async (): Promise<DnsAnswer<T>> => {
      if (this.count >= this.config.maxDnsQueriesPerScan) {
        throw new DnsBudgetExceededError(this.config.maxDnsQueriesPerScan);
      }
      this.count += 1;
      try {
        const records = await run();
        return records.length === 0 ? { kind: 'nodata' } : { kind: 'ok', records };
      } catch (err) {
        return classify<T>(err);
      }
    })();

    this.cache.set(key, promise);
    return promise;
  }

  a(name: string): Promise<DnsAnswer<string>> {
    return this.query('A', name, () => this.resolver.resolve4(name));
  }

  aaaa(name: string): Promise<DnsAnswer<string>> {
    return this.query('AAAA', name, () => this.resolver.resolve6(name));
  }

  mx(name: string): Promise<DnsAnswer<MxRecord>> {
    return this.query('MX', name, () => this.resolver.resolveMx(name));
  }

  /**
   * resolveTxt devolve string[][]: um array de pedacos de 255 bytes por
   * registro. Concatenamos os pedacos de CADA registro antes de devolver — sem
   * isso, um SPF longo o bastante para ser fatiado nunca casaria com /^v=spf1/.
   */
  txt(name: string): Promise<DnsAnswer<string>> {
    return this.query('TXT', name, async () => {
      const records = await this.resolver.resolveTxt(name);
      return records.map((chunks) => chunks.join(''));
    });
  }

  ns(name: string): Promise<DnsAnswer<string>> {
    return this.query('NS', name, () => this.resolver.resolveNs(name));
  }

  cname(name: string): Promise<DnsAnswer<string>> {
    return this.query('CNAME', name, () => this.resolver.resolveCname(name));
  }

  caa(name: string): Promise<DnsAnswer<CaaRecord>> {
    return this.query('CAA', name, async () => {
      const records = await this.resolver.resolveCaa(name);
      return records as unknown as CaaRecord[];
    });
  }
}
