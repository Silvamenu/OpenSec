import { describe, expect, it } from 'vitest';
import { isForbiddenIp, filterPublicAddresses } from './guard';

describe('isForbiddenIp', () => {
  const forbidden = [
    // Loopback e "esta rede"
    '127.0.0.1',
    '127.1.2.3',
    '0.0.0.0',
    // RFC1918
    '10.0.0.1',
    '10.255.255.255',
    '172.16.0.1',
    '172.31.255.255',
    '192.168.0.1',
    '192.168.1.254',
    // CGNAT
    '100.64.0.1',
    '100.127.255.255',
    // Link-local, incluindo os metadados de nuvem
    '169.254.0.1',
    '169.254.169.254',
    // Redes de teste e reservadas
    '192.0.2.1',
    '198.51.100.7',
    '203.0.113.9',
    '198.18.0.1',
    '224.0.0.1',
    '239.255.255.255',
    '240.0.0.1',
    '255.255.255.255',
    // IPv6
    '::1',
    '::',
    'fc00::1',
    'fd12:3456:789a::1',
    'fe80::1',
    'ff02::1',
    '2001:db8::1',
    '64:ff9b::1',
    'fd00:ec2::254',
    // Entrada invalida deve negar, nunca permitir
    'nao-e-um-ip',
    '',
    '999.999.999.999',
  ];

  it.each(forbidden)('bloqueia %s', (ip) => {
    expect(isForbiddenIp(ip)).toBe(true);
  });

  const allowed = [
    '1.1.1.1',
    '8.8.8.8',
    '140.82.114.3',
    '93.184.216.34',
    '172.32.0.1', // logo acima da faixa 172.16/12
    '100.128.0.1', // logo acima da faixa CGNAT
    '2606:4700:4700::1111',
    '2001:4860:4860::8888',
  ];

  it.each(allowed)('permite %s', (ip) => {
    expect(isForbiddenIp(ip)).toBe(false);
  });

  // Este e o bypass classico: sem desembrulhar o endereco mapeado, a
  // comparacao acontece contra a tabela IPv6 e 127.0.0.1 passa.
  it.each([
    '::ffff:127.0.0.1',
    '::ffff:10.0.0.1',
    '::ffff:169.254.169.254',
    '::ffff:192.168.1.1',
  ])('desembrulha e bloqueia o IPv4-mapeado %s', (ip) => {
    expect(isForbiddenIp(ip)).toBe(true);
  });

  it('permite um IPv4-mapeado publico', () => {
    expect(isForbiddenIp('::ffff:8.8.8.8')).toBe(false);
  });
});

describe('filterPublicAddresses', () => {
  it('mantem apenas os enderecos publicos', () => {
    const result = filterPublicAddresses([
      { address: '127.0.0.1' },
      { address: '8.8.8.8' },
      { address: '10.0.0.5' },
      { address: '1.1.1.1' },
    ]);
    expect(result.map((r) => r.address)).toEqual(['8.8.8.8', '1.1.1.1']);
  });

  it('devolve lista vazia quando todos sao privados', () => {
    expect(filterPublicAddresses([{ address: '192.168.0.1' }])).toEqual([]);
  });
});
