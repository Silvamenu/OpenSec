import ipaddr from 'ipaddr.js';

/**
 * Defesa contra SSRF.
 *
 * O servidor faz requisicoes de saida para um hostname fornecido pelo usuario,
 * entao esta e a superficie de maior risco do projeto. Este modulo decide, dado
 * um IP, se e permitido conectar. Ele e chamado pelo hook `lookup` do Agent do
 * undici (ver http-client.ts), o que significa que roda por conexao — inclusive
 * em cada salto de redirect. E isso que fecha a janela de DNS rebinding.
 */

/** Faixas IPv4 proibidas: privadas, reservadas, e metadados de nuvem. */
const FORBIDDEN_V4: [string, number][] = [
  ['0.0.0.0', 8], // "this network"
  ['10.0.0.0', 8], // RFC1918
  ['100.64.0.0', 10], // CGNAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local — inclui 169.254.169.254 (metadados AWS/GCP/Azure)
  ['172.16.0.0', 12], // RFC1918
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // TEST-NET-1
  ['192.168.0.0', 16], // RFC1918
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // TEST-NET-2
  ['203.0.113.0', 24], // TEST-NET-3
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reservado (inclui 255.255.255.255)
];

const FORBIDDEN_V6: [string, number][] = [
  ['::', 128], // unspecified
  ['::1', 128], // loopback
  ['fc00::', 7], // unique local (ULA)
  ['fe80::', 10], // link-local
  ['ff00::', 8], // multicast
  ['2001:db8::', 32], // documentacao
  ['64:ff9b::', 96], // NAT64
  ['100::', 64], // discard-only
];

/** IMDS v6 da AWS — endereco unico, fora das faixas acima. */
const AWS_IMDS_V6 = 'fd00:ec2::254';

function inAnyRange(addr: ipaddr.IPv4 | ipaddr.IPv6, ranges: [string, number][]): boolean {
  for (const [net, bits] of ranges) {
    try {
      const parsed = ipaddr.parse(net);
      if (parsed.kind() === addr.kind() && addr.match(parsed, bits)) return true;
    } catch {
      // faixa malformada na tabela — ignorada, mas nunca deve acontecer
    }
  }
  return false;
}

/**
 * True quando conectar a este IP e proibido.
 *
 * Enderecos IPv4-mapeados (::ffff:127.0.0.1) sao desembrulhados ANTES da
 * comparacao. Sem isso o bloqueio e trivialmente contornavel.
 */
export function isForbiddenIp(ip: string): boolean {
  let addr: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    addr = ipaddr.parse(ip);
  } catch {
    return true; // nao conseguimos entender: negar
  }

  if (addr.kind() === 'ipv6') {
    const v6 = addr as ipaddr.IPv6;
    if (v6.toNormalizedString() === ipaddr.parse(AWS_IMDS_V6).toNormalizedString()) return true;
    if (v6.isIPv4MappedAddress()) {
      return inAnyRange(v6.toIPv4Address(), FORBIDDEN_V4);
    }
    return inAnyRange(v6, FORBIDDEN_V6);
  }

  return inAnyRange(addr, FORBIDDEN_V4);
}

export class BlockedTargetError extends Error {
  readonly code = 'BLOCKED_TARGET';
  constructor(target: string) {
    super(`Alvo bloqueado por politica de seguranca: ${target}`);
    this.name = 'BlockedTargetError';
  }
}

/** Lanca BlockedTargetError se qualquer coisa alem de um IP publico for passada. */
export function assertPublicIp(ip: string): void {
  if (isForbiddenIp(ip)) throw new BlockedTargetError(ip);
}

/** Filtra uma lista de enderecos resolvidos, mantendo apenas os publicos. */
export function filterPublicAddresses<T extends { address: string }>(addrs: T[]): T[] {
  return addrs.filter((a) => !isForbiddenIp(a.address));
}
