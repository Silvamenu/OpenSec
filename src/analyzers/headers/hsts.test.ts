import { describe, expect, it } from 'vitest';
import { evaluateHsts, parseHsts } from './hsts';

describe('parseHsts', () => {
  it('extrai max-age, includeSubDomains e preload', () => {
    const policy = parseHsts('max-age=31536000; includeSubDomains; preload');
    expect(policy).toEqual({ maxAge: 31536000, includeSubDomains: true, preload: true });
  });

  it('e insensivel a caixa e a espacos', () => {
    const policy = parseHsts('  MAX-AGE = 600 ;  INCLUDESUBDOMAINS  ');
    expect(policy.maxAge).toBe(600);
    expect(policy.includeSubDomains).toBe(true);
  });

  it('aceita max-age entre aspas', () => {
    expect(parseHsts('max-age="86400"').maxAge).toBe(86400);
  });

  it('devolve maxAge nulo quando o valor e invalido', () => {
    expect(parseHsts('max-age=abc').maxAge).toBeNull();
    expect(parseHsts('includeSubDomains').maxAge).toBeNull();
  });

  it('mantem o primeiro max-age quando ha repeticao', () => {
    expect(parseHsts('max-age=100; max-age=99999999').maxAge).toBe(100);
  });
});

describe('evaluateHsts', () => {
  it('reporta ausencia', () => {
    expect(evaluateHsts(null, null).findings).toContain('headers.hsts.missing');
  });

  // Navegadores IGNORAM HSTS recebido por HTTP. Contar esse cabecalho inflaria
  // a nota de um site que nao esta protegido.
  it('nao aceita HSTS vindo apenas da resposta HTTP', () => {
    const result = evaluateHsts(null, 'max-age=31536000');
    expect(result.findings).toContain('headers.hsts.missing');
    expect(result.findings).toContain('headers.hsts.http-only');
    expect(result.policy).toBeNull();
  });

  it('sinaliza max-age curto demais', () => {
    const result = evaluateHsts('max-age=300; includeSubDomains', null);
    expect(result.findings).toContain('headers.hsts.short-max-age');
    expect(result.params['headers.hsts.short-max-age']).toEqual({ maxAge: 300 });
  });

  it('sinaliza max-age intermediario', () => {
    expect(evaluateHsts('max-age=2592000; includeSubDomains', null).findings).toContain(
      'headers.hsts.medium-max-age',
    );
  });

  it('sinaliza falta de includeSubDomains', () => {
    expect(evaluateHsts('max-age=31536000', null).findings).toContain(
      'headers.hsts.no-include-subdomains',
    );
  });

  it('nao acusa nada numa politica ideal', () => {
    const result = evaluateHsts('max-age=31536000; includeSubDomains; preload', null);
    expect(result.findings).toEqual([]);
    expect(result.policy?.preload).toBe(true);
  });
});
