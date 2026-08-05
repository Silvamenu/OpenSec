import type { ScanReport } from '@/core/types';

/**
 * Interface de persistencia.
 *
 * Na v0.1 so existe a implementacao em memoria — o banco entra na v1.0, junto
 * com historico e usuarios. `listByDomain` ja aparece aqui sem nenhum chamador
 * de proposito: e a costura onde o historico e a comparacao entre datas entram
 * sem refatorar a rota nem o orquestrador.
 */
export interface ScanStore {
  save(report: ScanReport): Promise<void>;
  get(id: string): Promise<ScanReport | null>;
  listByDomain(domain: string, limit?: number): Promise<ScanReport[]>;
}

const MAX_ENTRIES = 200;
const TTL_MS = 60 * 60 * 1000;

class MemoryScanStore implements ScanStore {
  private readonly entries = new Map<string, { report: ScanReport; expiresAt: number }>();

  save(report: ScanReport): Promise<void> {
    this.evict();
    this.entries.set(report.scanId, { report, expiresAt: Date.now() + TTL_MS });
    return Promise.resolve();
  }

  get(id: string): Promise<ScanReport | null> {
    const entry = this.entries.get(id);
    if (!entry) return Promise.resolve(null);
    if (entry.expiresAt <= Date.now()) {
      this.entries.delete(id);
      return Promise.resolve(null);
    }
    return Promise.resolve(entry.report);
  }

  listByDomain(domain: string, limit = 10): Promise<ScanReport[]> {
    const now = Date.now();
    return Promise.resolve(
      [...this.entries.values()]
        .filter((e) => e.expiresAt > now && e.report.domain === domain)
        .map((e) => e.report)
        .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
        .slice(0, limit),
    );
  }

  private evict(): void {
    const now = Date.now();
    for (const [id, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(id);
    }
    while (this.entries.size >= MAX_ENTRIES) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}

const store: ScanStore = new MemoryScanStore();

export function getScanStore(): ScanStore {
  return store;
}
