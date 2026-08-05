import type { ScanConfig } from './types';

/** Versao do motor de scoring. Muda quando pesos ou rubricas mudam. */
export const ENGINE_VERSION = '0.1.0';

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadScanConfig(): ScanConfig {
  const contact = process.env['OPENSEC_CONTACT_URL'] ?? 'https://github.com/Silvamenu/OpenSec';
  const servers = process.env['OPENSEC_DNS_SERVERS'];

  return {
    maxRedirects: intFromEnv('OPENSEC_MAX_REDIRECTS', 5),
    requestTimeoutMs: intFromEnv('OPENSEC_REQUEST_TIMEOUT_MS', 8_000),
    totalScanMs: intFromEnv('OPENSEC_MAX_SCAN_MS', 25_000),
    maxBodyBytes: intFromEnv('OPENSEC_MAX_BODY_BYTES', 512 * 1024),
    maxRequestsPerScan: intFromEnv('OPENSEC_MAX_REQUESTS', 40),
    maxDnsQueriesPerScan: intFromEnv('OPENSEC_MAX_DNS_QUERIES', 80),
    concurrency: intFromEnv('OPENSEC_CONCURRENCY', 4),
    // Identificavel e rastreavel: quem receber nosso trafego precisa conseguir
    // descobrir o que somos e como nos contatar.
    userAgent: `OpenSec/0.1 (+${contact}; scanner passivo de configuracao publica)`,
    dnsServers: servers ? servers.split(',').map((s) => s.trim()) : null,
  };
}
