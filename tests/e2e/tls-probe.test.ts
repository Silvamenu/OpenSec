import { describe, expect, it } from 'vitest';
import dns from 'node:dns/promises';
import { fetchCertificate, probeTlsVersions } from '@/net/tls-probe';

/**
 * Testes que abrem conexoes REAIS. Ficam fora do CI de PR — dependem de hosts
 * externos e falhariam por motivos alheios ao codigo. Rodam no job semanal.
 *
 *   npm run test:e2e
 *
 * O corpus canonico e o badssl.com, que mantem subdominios com defeitos
 * especificos e estaveis.
 *
 * ATENCAO: num ambiente com proxy TLS interceptador (varios sandboxes de CI e
 * de desenvolvimento remoto usam um), estes testes observam o certificado do
 * proxy, nao o do alvo, e vao falhar de forma enganosa. Rode fora do proxy.
 */
const enabled = process.env['OPENSEC_E2E'] === '1';

async function firstIp(host: string): Promise<string> {
  const addresses = await dns.resolve4(host);
  const ip = addresses[0];
  if (!ip) throw new Error(`sem registro A para ${host}`);
  return ip;
}

function opts(host: string, ip: string) {
  return { host, ip, timeoutMs: 15_000, signal: AbortSignal.timeout(30_000) };
}

describe.skipIf(!enabled)('probeTlsVersions (rede)', () => {
  it('detecta TLS 1.2 e 1.3 num host moderno', async () => {
    const host = 'badssl.com';
    const results = await probeTlsVersions(opts(host, await firstIp(host)));

    const byVersion = new Map(results.map((r) => [r.version, r]));
    expect(byVersion.get('TLSv1.2')?.support).toBe('supported');
    expect(byVersion.get('TLSv1.3')?.support).toBe('supported');
  });

  // O teste que justifica todo o tratamento de SECLEVEL: sem ele, o resultado
  // aqui viria como 'untested' e o achado mais importante do modulo nunca
  // dispararia.
  it('detecta TLS 1.0 habilitado em tls-v1-0.badssl.com', async () => {
    const host = 'tls-v1-0.badssl.com';
    const results = await probeTlsVersions({ ...opts(host, await firstIp(host)) });
    const tls10 = results.find((r) => r.version === 'TLSv1');

    expect(tls10?.support, `detalhe: ${tls10?.detail ?? 'n/a'}`).toBe('supported');
  });
});

describe.skipIf(!enabled)('fetchCertificate (rede)', () => {
  it('le a cadeia de um host saudavel', async () => {
    const host = 'badssl.com';
    const cert = await fetchCertificate(opts(host, await firstIp(host)));

    expect(cert).not.toBeNull();
    expect(cert!.authorized).toBe(true);
    expect(cert!.chainLength).toBeGreaterThan(1);
    expect(cert!.daysUntilExpiry).toBeGreaterThan(0);
    expect(cert!.hashAlgorithm).toMatch(/SHA-(256|384|512)/);
  });

  it('detecta certificado expirado', async () => {
    const host = 'expired.badssl.com';
    const cert = await fetchCertificate(opts(host, await firstIp(host)));

    expect(cert).not.toBeNull();
    expect(cert!.daysUntilExpiry).toBeLessThan(0);
    expect(cert!.authorized).toBe(false);
  });

  it('detecta certificado autoassinado', async () => {
    const host = 'self-signed.badssl.com';
    const cert = await fetchCertificate(opts(host, await firstIp(host)));

    expect(cert).not.toBeNull();
    expect(cert!.authorized).toBe(false);
    expect(cert!.selfSigned || cert!.authorizationError).toBeTruthy();
  });

  it('detecta hostname fora dos SANs', async () => {
    const host = 'wrong.host.badssl.com';
    const cert = await fetchCertificate(opts(host, await firstIp(host)));

    expect(cert).not.toBeNull();
    expect(cert!.subjectAltNames).not.toContain('wrong.host.badssl.com');
  });

  it('detecta cadeia incompleta', async () => {
    const host = 'incomplete-chain.badssl.com';
    const cert = await fetchCertificate(opts(host, await firstIp(host)));

    expect(cert).not.toBeNull();
    expect(cert!.authorized).toBe(false);
  });
});
