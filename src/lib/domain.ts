import { parse as parseTld } from 'tldts';

/**
 * Normalizacao e validacao do dominio de entrada.
 *
 * Duas pegadinhas tratadas aqui:
 *
 * 1. IDN — normalizar para punycode ASCII ANTES de validar. Sem isso,
 *    `еxample.com` (com "е" cirilico) passa por qualquer logica baseada em
 *    string. Guardamos as duas formas: exibimos a Unicode, escaneamos a ASCII.
 *
 * 2. Sufixo publico — `empresa.com.br`, o exemplo do proprio usuario, quebra
 *    extracao ingenua de apice (`split('.').slice(-2)` daria `com.br`). A
 *    Public Suffix List via tldts e obrigatoria, nao um luxo.
 */

export class InvalidDomainError extends Error {
  readonly code = 'INVALID_DOMAIN';
  constructor(
    message: string,
    readonly reason: string,
  ) {
    super(message);
    this.name = 'InvalidDomainError';
  }
}

export interface NormalisedDomain {
  /** Punycode ASCII, minusculo, sem ponto final. Use isto para escanear. */
  ascii: string;
  /** Forma Unicode, para exibir ao usuario. */
  display: string;
  /** eTLD+1. */
  registrable: string;
}

/** Sufixos que sempre apontam para dentro da rede — nunca escaneados. */
const INTERNAL_SUFFIXES = ['.local', '.internal', '.home.arpa', '.localdomain', '.localhost'];

export function normaliseDomain(input: string): NormalisedDomain {
  let raw = input.trim().toLowerCase();
  if (!raw) throw new InvalidDomainError('Dominio vazio.', 'empty');

  // Aceita que o usuario cole uma URL completa.
  if (raw.includes('://')) {
    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      throw new InvalidDomainError('URL invalida.', 'malformed_url');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new InvalidDomainError('Apenas http e https sao suportados.', 'bad_scheme');
    }
    if (parsed.username || parsed.password) {
      throw new InvalidDomainError('Credenciais na URL nao sao aceitas.', 'has_credentials');
    }
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      throw new InvalidDomainError('Apenas as portas 80 e 443 sao analisadas.', 'bad_port');
    }
    raw = parsed.hostname;
  }

  if (raw.includes('@')) {
    throw new InvalidDomainError('Credenciais na URL nao sao aceitas.', 'has_credentials');
  }
  // Um host com ":" aqui e porta explicita (IPv6 literal e barrado logo abaixo).
  if (raw.includes(':')) {
    throw new InvalidDomainError('Informe apenas o dominio, sem porta.', 'bad_port');
  }
  if (raw.includes('/')) raw = raw.split('/')[0] ?? '';

  raw = raw.replace(/\.+$/, ''); // ponto final do FQDN
  if (raw.startsWith('[')) {
    throw new InvalidDomainError('Enderecos IP nao sao aceitos.', 'ip_literal');
  }

  // IP literal: bloqueado. O OpenSec analisa dominios, e aceitar IP seria a
  // porta de entrada mais obvia para SSRF.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(raw)) {
    throw new InvalidDomainError('Enderecos IP nao sao aceitos, apenas dominios.', 'ip_literal');
  }

  if (raw === 'localhost' || INTERNAL_SUFFIXES.some((s) => raw.endsWith(s))) {
    throw new InvalidDomainError('Dominios internos nao podem ser analisados.', 'internal');
  }

  // Converte IDN -> punycode. O construtor de URL faz isso de forma confiavel.
  let ascii: string;
  try {
    ascii = new URL(`https://${raw}`).hostname;
  } catch {
    throw new InvalidDomainError('Dominio invalido.', 'malformed');
  }
  if (!ascii) throw new InvalidDomainError('Dominio invalido.', 'malformed');

  if (ascii.length > 253) {
    throw new InvalidDomainError('Dominio longo demais.', 'too_long');
  }
  if (!/^[a-z0-9.-]+$/.test(ascii)) {
    throw new InvalidDomainError('Dominio contem caracteres invalidos.', 'bad_charset');
  }
  for (const label of ascii.split('.')) {
    if (!label || label.length > 63 || label.startsWith('-') || label.endsWith('-')) {
      throw new InvalidDomainError('Dominio invalido.', 'bad_label');
    }
  }

  const info = parseTld(ascii, { allowPrivateDomains: false });
  if (!info.publicSuffix || !info.domain || !info.isIcann) {
    throw new InvalidDomainError(
      'Dominio sem sufixo publico valido (ex.: .com, .com.br).',
      'no_public_suffix',
    );
  }

  let display = ascii;
  try {
    display = new URL(`https://${ascii}`).hostname;
    // Reexibe em Unicode quando a entrada original ja era Unicode.
    if (raw !== ascii) display = raw;
  } catch {
    /* mantem ascii */
  }

  return { ascii, display, registrable: info.domain };
}
