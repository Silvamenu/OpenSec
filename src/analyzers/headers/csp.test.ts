import { describe, expect, it } from 'vitest';
import { evaluateCsp, parseCsp } from './csp';

describe('parseCsp', () => {
  it('tokeniza diretivas e fontes', () => {
    const result = parseCsp("default-src 'self'; script-src 'self' https://cdn.example.com");
    expect(result.get('default-src')).toEqual(["'self'"]);
    expect(result.get('script-src')).toEqual(["'self'", 'https://cdn.example.com']);
  });

  it('honra a primeira ocorrencia de uma diretiva repetida, como o navegador', () => {
    const result = parseCsp("script-src 'self'; script-src 'unsafe-inline'");
    expect(result.get('script-src')).toEqual(["'self'"]);
  });

  it('ignora segmentos vazios e normaliza caixa da diretiva', () => {
    const result = parseCsp("  ;; DEFAULT-SRC 'none' ;; ");
    expect(result.get('default-src')).toEqual(["'none'"]);
  });
});

describe('evaluateCsp', () => {
  it('reporta ausencia quando nao ha politica alguma', () => {
    expect(evaluateCsp(null, null).findings).toContain('headers.csp.missing');
  });

  it('distingue politica apenas em modo de relatorio', () => {
    const result = evaluateCsp(null, "default-src 'self'");
    expect(result.findings).toContain('headers.csp.report-only-only');
    expect(result.findings).not.toContain('headers.csp.missing');
  });

  it('sinaliza unsafe-inline sem nonce', () => {
    const result = evaluateCsp("script-src 'self' 'unsafe-inline'", null);
    expect(result.findings).toContain('headers.csp.unsafe-inline');
  });

  // A nuance que a maioria dos scanners erra: com nonce presente, navegadores
  // modernos ignoram o 'unsafe-inline', entao a protecao real continua de pe.
  it('rebaixa unsafe-inline quando ha nonce junto', () => {
    const result = evaluateCsp("script-src 'self' 'unsafe-inline' 'nonce-abc123'", null);
    expect(result.findings).toContain('headers.csp.unsafe-inline-with-nonce');
    expect(result.findings).not.toContain('headers.csp.unsafe-inline');
  });

  it('rebaixa unsafe-inline quando ha hash junto', () => {
    const result = evaluateCsp("script-src 'unsafe-inline' 'sha256-AAA='", null);
    expect(result.findings).toContain('headers.csp.unsafe-inline-with-nonce');
  });

  it('sinaliza unsafe-eval', () => {
    expect(evaluateCsp("script-src 'self' 'unsafe-eval'", null).findings).toContain(
      'headers.csp.unsafe-eval',
    );
  });

  it.each(['*', 'http:', 'data:'])('sinaliza a origem curinga %s', (source) => {
    const result = evaluateCsp(`script-src 'self' ${source}`, null);
    expect(result.findings).toContain('headers.csp.wildcard-source');
    expect(result.params['headers.csp.wildcard-source']).toEqual({ source });
  });

  it('exige default-src ou script-src', () => {
    expect(evaluateCsp("img-src 'self'", null).findings).toContain('headers.csp.no-default-src');
    expect(evaluateCsp("default-src 'self'", null).findings).not.toContain(
      'headers.csp.no-default-src',
    );
  });

  it('usa default-src como fallback para scripts', () => {
    const result = evaluateCsp("default-src 'self' 'unsafe-inline'", null);
    expect(result.findings).toContain('headers.csp.unsafe-inline');
  });

  it('sinaliza ausencia de frame-ancestors', () => {
    expect(evaluateCsp("default-src 'self'", null).findings).toContain(
      'headers.csp.no-frame-ancestors',
    );
    expect(
      evaluateCsp("default-src 'self'; frame-ancestors 'none'", null).findings,
    ).not.toContain('headers.csp.no-frame-ancestors');
  });

  it('nao acusa nada alem do esperado numa politica solida', () => {
    const result = evaluateCsp(
      "default-src 'self'; script-src 'self' 'nonce-x'; object-src 'none'; frame-ancestors 'none'",
      null,
    );
    expect(result.findings).toEqual([]);
  });
});
