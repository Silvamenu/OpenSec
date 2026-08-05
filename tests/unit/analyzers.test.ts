import { describe, expect, it } from 'vitest';
import { headersAnalyzer } from '@/analyzers/headers';
import { tlsAnalyzer } from '@/analyzers/tls';
import { certificateAnalyzer, matchesSan } from '@/analyzers/certificate';
import { fakeContext, makeCertificate, makeProbe } from '../helpers/context';

const SECURE_HEADERS = {
  'content-security-policy':
    "default-src 'self'; script-src 'self' 'nonce-abc'; object-src 'none'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-embedder-policy': 'require-corp',
};

describe('headersAnalyzer', () => {
  it('da nota alta para um site bem configurado', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({ headers: SECURE_HEADERS }),
      responses: {
        'http://exemplo.test/': makeProbe({
          status: 301,
          headers: { location: 'https://exemplo.test/' },
        }),
      },
    });

    const result = await headersAnalyzer.run(ctx);
    expect(result.status).toBe('ok');
    expect(result.score).toBe(100);
    expect(result.findings).toEqual([]);
  });

  it('acusa os cabecalhos ausentes num site sem nenhuma protecao', async () => {
    const ctx = fakeContext({ homepage: makeProbe({ headers: {} }) });
    const result = await headersAnalyzer.run(ctx);

    const ids = result.findings.map((f) => f.id);
    expect(ids).toContain('headers.csp.missing');
    expect(ids).toContain('headers.hsts.missing');
    expect(ids).toContain('headers.xfo.missing');
    expect(ids).toContain('headers.nosniff.missing');
    expect(result.status).toBe('fail');
  });

  it('acusa ausencia de redirecionamento quando o HTTP responde 200', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({ headers: SECURE_HEADERS }),
      responses: { 'http://exemplo.test/': makeProbe({ status: 200 }) },
    });
    const result = await headersAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('headers.redirect.missing');
  });

  it('nao penaliza quando nao existe listener HTTP', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({ headers: SECURE_HEADERS }),
      responses: {
        'http://exemplo.test/': makeProbe({
          status: 0,
          error: { code: 'ECONNREFUSED', message: 'recusado' },
        }),
      },
    });
    const result = await headersAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).not.toContain('headers.redirect.missing');
  });

  // Um site que nos bloqueia nao e um site inseguro: precisa sair da nota, nao
  // ser penalizado.
  it('reporta erro (e nao falha) quando o WAF bloqueia', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({ status: 403, headers: { 'cf-mitigated': 'challenge' } }),
    });
    const result = await headersAnalyzer.run(ctx);
    expect(result.status).toBe('error');
    expect(result.score).toBeNull();
    expect(result.findings.map((f) => f.id)).toContain('notice.waf.blocked');
  });

  it('aceita frame-ancestors no CSP no lugar do X-Frame-Options', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({
        headers: { ...SECURE_HEADERS, 'x-frame-options': '' },
      }),
    });
    const result = await headersAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).not.toContain('headers.xfo.missing');
  });

  it('sinaliza exposicao de versao do servidor', async () => {
    const ctx = fakeContext({
      homepage: makeProbe({
        headers: { ...SECURE_HEADERS, server: 'nginx/1.18.0', 'x-powered-by': 'PHP/7.4.3' },
      }),
    });
    const ids = (await headersAnalyzer.run(ctx)).findings.map((f) => f.id);
    expect(ids).toContain('headers.disclosure.server-version');
    expect(ids).toContain('headers.disclosure.powered-by');
  });
});

describe('tlsAnalyzer', () => {
  it('penaliza fortemente um servidor que aceita TLS 1.0', async () => {
    const ctx = fakeContext({
      tlsVersions: [
        { version: 'TLSv1', support: 'supported', cipher: 'ECDHE-RSA-AES128-SHA' },
        { version: 'TLSv1.1', support: 'supported', cipher: 'ECDHE-RSA-AES128-SHA' },
        { version: 'TLSv1.2', support: 'supported', cipher: 'ECDHE-RSA-AES128-GCM-SHA256' },
        { version: 'TLSv1.3', support: 'supported', cipher: 'TLS_AES_256_GCM_SHA384' },
      ],
    });

    const result = await tlsAnalyzer.run(ctx);
    const ids = result.findings.map((f) => f.id);
    expect(ids).toContain('tls.legacy.tls10');
    expect(ids).toContain('tls.legacy.tls11');
    expect(result.status).toBe('fail');
    // 100 - 40 - 25 = 35, que da 2 estrelas — o cenario do exemplo original.
    expect(result.score).toBe(35);
  });

  it('da nota cheia para TLS 1.2 + 1.3 apenas', async () => {
    const ctx = fakeContext({
      tlsVersions: [
        { version: 'TLSv1', support: 'unsupported' },
        { version: 'TLSv1.1', support: 'unsupported' },
        { version: 'TLSv1.2', support: 'supported', cipher: 'ECDHE-RSA-AES128-GCM-SHA256' },
        { version: 'TLSv1.3', support: 'supported', cipher: 'TLS_AES_256_GCM_SHA384' },
      ],
    });
    const result = await tlsAnalyzer.run(ctx);
    expect(result.score).toBe(100);
    expect(result.status).toBe('ok');
  });

  // A distincao central do modulo: "nosso OpenSSL recusou" nao e "o servidor
  // recusou". Reportar o primeiro como ausencia de suporte seria falso.
  it('reporta versoes nao testadas sem descontar pontos', async () => {
    const ctx = fakeContext({
      tlsVersions: [
        { version: 'TLSv1', support: 'untested', detail: 'ERR_SSL_NO_PROTOCOLS_AVAILABLE' },
        { version: 'TLSv1.1', support: 'untested', detail: 'ERR_SSL_NO_PROTOCOLS_AVAILABLE' },
        { version: 'TLSv1.2', support: 'supported', cipher: 'ECDHE-RSA-AES128-GCM-SHA256' },
        { version: 'TLSv1.3', support: 'supported', cipher: 'TLS_AES_256_GCM_SHA384' },
      ],
    });
    const result = await tlsAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('tls.version.untested');
    expect(result.score).toBe(100);
    expect(result.data.hasUntested).toBe(true);
  });

  it('vira erro quando nenhuma sonda completa', async () => {
    const ctx = fakeContext({
      tlsVersions: [
        { version: 'TLSv1', support: 'error', detail: 'TIMEOUT' },
        { version: 'TLSv1.1', support: 'error', detail: 'TIMEOUT' },
        { version: 'TLSv1.2', support: 'error', detail: 'TIMEOUT' },
        { version: 'TLSv1.3', support: 'error', detail: 'TIMEOUT' },
      ],
    });
    const result = await tlsAnalyzer.run(ctx);
    expect(result.status).toBe('error');
    expect(result.score).toBeNull();
  });

  it('sinaliza ausencia de forward secrecy', async () => {
    const ctx = fakeContext({
      tlsVersions: [
        { version: 'TLSv1', support: 'unsupported' },
        { version: 'TLSv1.1', support: 'unsupported' },
        { version: 'TLSv1.2', support: 'supported', cipher: 'AES128-GCM-SHA256' },
        { version: 'TLSv1.3', support: 'unsupported' },
      ],
    });
    const ids = (await tlsAnalyzer.run(ctx)).findings.map((f) => f.id);
    expect(ids).toContain('tls.forward-secrecy.missing');
  });
});

describe('certificateAnalyzer', () => {
  it('aprova um certificado saudavel', async () => {
    const ctx = fakeContext({ certificate: makeCertificate() });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.score).toBe(100);
    expect(result.findings).toEqual([]);
  });

  it('acusa certificado expirado', async () => {
    const ctx = fakeContext({ certificate: makeCertificate({ daysUntilExpiry: -3 }) });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('certificate.expired');
    expect(result.findings[0]!.params).toEqual({ days: 3 });
  });

  it.each([
    [10, 'certificate.expiring-critical'],
    [25, 'certificate.expiring-soon'],
  ])('acusa validade curta (%i dias)', async (days, expected) => {
    const ctx = fakeContext({ certificate: makeCertificate({ daysUntilExpiry: days }) });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain(expected);
  });

  it('acusa certificado autoassinado', async () => {
    const ctx = fakeContext({ certificate: makeCertificate({ selfSigned: true }) });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('certificate.self-signed');
  });

  it('acusa cadeia incompleta', async () => {
    const ctx = fakeContext({
      certificate: makeCertificate({
        authorized: false,
        authorizationError: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
      }),
    });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('certificate.chain-incomplete');
  });

  it('acusa dominio fora dos SANs', async () => {
    const ctx = fakeContext({
      certificate: makeCertificate({ subjectAltNames: ['outro.test'] }),
    });
    const result = await certificateAnalyzer.run(ctx);
    expect(result.findings.map((f) => f.id)).toContain('certificate.hostname-mismatch');
  });

  it('acusa assinatura SHA-1 e chave curta', async () => {
    const ctx = fakeContext({
      certificate: makeCertificate({ hashAlgorithm: 'SHA-1', keyBits: 1024 }),
    });
    const ids = (await certificateAnalyzer.run(ctx)).findings.map((f) => f.id);
    expect(ids).toContain('certificate.weak-signature');
    expect(ids).toContain('certificate.weak-key');
  });

  it('vira erro quando nao ha certificado', async () => {
    const result = await certificateAnalyzer.run(fakeContext({ certificate: null }));
    expect(result.status).toBe('error');
    expect(result.score).toBeNull();
  });
});

describe('matchesSan', () => {
  it.each([
    ['exemplo.com', 'exemplo.com', true],
    ['EXEMPLO.com', 'exemplo.COM', true],
    ['loja.exemplo.com', '*.exemplo.com', true],
    ['exemplo.com', '*.exemplo.com', false],
    // Curinga cobre exatamente um rotulo.
    ['a.b.exemplo.com', '*.exemplo.com', false],
    ['outro.com', 'exemplo.com', false],
  ])('%s contra %s -> %s', (host, san, expected) => {
    expect(matchesSan(host, san)).toBe(expected);
  });
});
