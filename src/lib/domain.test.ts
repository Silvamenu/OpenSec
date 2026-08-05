import { describe, expect, it } from 'vitest';
import { InvalidDomainError, normaliseDomain } from './domain';

describe('normaliseDomain', () => {
  it('normaliza um dominio simples', () => {
    const result = normaliseDomain('Exemplo.COM');
    expect(result.ascii).toBe('exemplo.com');
    expect(result.registrable).toBe('exemplo.com');
  });

  // O dominio de exemplo do proprio projeto: split('.').slice(-2) daria
  // "com.br", que nao e o apice. Por isso a Public Suffix List e obrigatoria.
  it('extrai o apice correto de um sufixo de multiplos rotulos', () => {
    expect(normaliseDomain('empresa.com.br').registrable).toBe('empresa.com.br');
    expect(normaliseDomain('loja.empresa.com.br').registrable).toBe('empresa.com.br');
    expect(normaliseDomain('sub.dominio.co.uk').registrable).toBe('dominio.co.uk');
  });

  it('aceita uma URL completa colada pelo usuario', () => {
    expect(normaliseDomain('https://empresa.com.br/contato?x=1').ascii).toBe('empresa.com.br');
  });

  it('remove o ponto final do FQDN', () => {
    expect(normaliseDomain('exemplo.com.').ascii).toBe('exemplo.com');
  });

  // Sem normalizar IDN para punycode antes de validar, "еxample.com" com "е"
  // cirilico passaria por qualquer logica baseada em string.
  it('converte IDN para punycode e preserva a forma de exibicao', () => {
    const result = normaliseDomain('açaí.com.br');
    expect(result.ascii).toBe('xn--aa-4iaz.com.br');
    expect(result.ascii).toMatch(/^[a-z0-9.-]+$/);
    expect(result.display).toBe('açaí.com.br');
  });

  it('normaliza homoglifos cirilicos para punycode em vez de deixar passar', () => {
    const result = normaliseDomain('еxample.com');
    expect(result.ascii.startsWith('xn--')).toBe(true);
    expect(result.ascii).not.toBe('example.com');
  });

  const rejected: Array<[string, string]> = [
    ['', 'empty'],
    ['127.0.0.1', 'ip_literal'],
    ['192.168.1.1', 'ip_literal'],
    ['localhost', 'internal'],
    ['servidor.local', 'internal'],
    ['api.internal', 'internal'],
    ['algo.home.arpa', 'internal'],
    ['app.localhost', 'internal'],
    ['exemplo.com:8080', 'bad_port'],
    ['ftp://exemplo.com', 'bad_scheme'],
    ['https://user:pass@exemplo.com', 'has_credentials'],
    ['user@exemplo.com', 'has_credentials'],
    ['semsufixopublico', 'no_public_suffix'],
    ['exemplo.invalidtld', 'no_public_suffix'],
  ];

  it.each(rejected)('rejeita %s com motivo %s', (input, reason) => {
    try {
      normaliseDomain(input);
      throw new Error(`esperava rejeitar ${input}`);
    } catch (err) {
      expect(err).toBeInstanceOf(InvalidDomainError);
      expect((err as InvalidDomainError).reason).toBe(reason);
    }
  });

  it('rejeita rotulo longo demais', () => {
    expect(() => normaliseDomain(`${'a'.repeat(64)}.com`)).toThrow(InvalidDomainError);
  });

  it('aceita as portas padrao explicitas', () => {
    expect(normaliseDomain('https://exemplo.com:443/').ascii).toBe('exemplo.com');
    expect(normaliseDomain('http://exemplo.com:80/').ascii).toBe('exemplo.com');
  });
});
