/**
 * Leitura minima de DER, só o suficiente para extrair o algoritmo de assinatura
 * de um certificado X.509.
 *
 * Por que isto existe: o Node NAO expoe o algoritmo de assinatura em lugar
 * nenhum — nem em tls.getPeerCertificate(), nem em crypto.X509Certificate. A
 * alternativa seria @peculiar/x509, mas ela usa injecao de dependencia via
 * tsyringe e exige um polyfill global de reflect-metadata, que quebra o build do
 * Next. Sessenta linhas de parser sob nosso controle saem mais baratas do que
 * uma dependencia que precisa remendar o runtime.
 *
 * Estrutura relevante (RFC 5280):
 *
 *   Certificate ::= SEQUENCE {
 *     tbsCertificate      TBSCertificate,      -- pulamos
 *     signatureAlgorithm  AlgorithmIdentifier, -- queremos o OID daqui
 *     signatureValue      BIT STRING
 *   }
 */

interface Tlv {
  tag: number;
  /** Offset do primeiro byte de conteudo. */
  start: number;
  length: number;
  /** Offset logo apos o conteudo. */
  end: number;
}

function readTlv(buf: Uint8Array, offset: number): Tlv | null {
  if (offset + 2 > buf.length) return null;

  const tag = buf[offset]!;
  let cursor = offset + 1;
  let length = buf[cursor]!;
  cursor += 1;

  if (length & 0x80) {
    const lengthBytes = length & 0x7f;
    // Comprimento indefinido (0x80) nao ocorre em DER; tamanhos absurdos sao
    // certificado malformado.
    if (lengthBytes === 0 || lengthBytes > 4) return null;
    if (cursor + lengthBytes > buf.length) return null;

    length = 0;
    for (let i = 0; i < lengthBytes; i++) {
      length = length * 256 + buf[cursor]!;
      cursor += 1;
    }
  }

  const end = cursor + length;
  if (end > buf.length) return null;
  return { tag, start: cursor, length, end };
}

function decodeOid(bytes: Uint8Array): string | null {
  if (bytes.length === 0) return null;

  const first = bytes[0]!;
  const parts: number[] = [Math.floor(first / 40), first % 40];

  let value = 0;
  for (let i = 1; i < bytes.length; i++) {
    const byte = bytes[i]!;
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) {
      parts.push(value);
      value = 0;
    }
  }

  return parts.join('.');
}

const TAG_SEQUENCE = 0x30;
const TAG_OID = 0x06;

/** OIDs de assinatura mais comuns, mapeados para nomes legiveis. */
const SIGNATURE_ALGORITHMS: Record<string, { name: string; hash: string | null }> = {
  '1.2.840.113549.1.1.4': { name: 'RSA', hash: 'MD5' },
  '1.2.840.113549.1.1.5': { name: 'RSA', hash: 'SHA-1' },
  '1.2.840.113549.1.1.10': { name: 'RSA-PSS', hash: null },
  '1.2.840.113549.1.1.11': { name: 'RSA', hash: 'SHA-256' },
  '1.2.840.113549.1.1.12': { name: 'RSA', hash: 'SHA-384' },
  '1.2.840.113549.1.1.13': { name: 'RSA', hash: 'SHA-512' },
  '1.2.840.10040.4.3': { name: 'DSA', hash: 'SHA-1' },
  '1.2.840.10045.4.1': { name: 'ECDSA', hash: 'SHA-1' },
  '1.2.840.10045.4.3.2': { name: 'ECDSA', hash: 'SHA-256' },
  '1.2.840.10045.4.3.3': { name: 'ECDSA', hash: 'SHA-384' },
  '1.2.840.10045.4.3.4': { name: 'ECDSA', hash: 'SHA-512' },
  '1.3.101.112': { name: 'Ed25519', hash: null },
  '1.3.101.113': { name: 'Ed448', hash: null },
};

export interface SignatureAlgorithm {
  oid: string;
  name: string | null;
  hash: string | null;
}

export function parseSignatureAlgorithm(der: Uint8Array): SignatureAlgorithm | null {
  const certificate = readTlv(der, 0);
  if (!certificate || certificate.tag !== TAG_SEQUENCE) return null;

  const tbsCertificate = readTlv(der, certificate.start);
  if (!tbsCertificate || tbsCertificate.tag !== TAG_SEQUENCE) return null;

  const algorithmIdentifier = readTlv(der, tbsCertificate.end);
  if (!algorithmIdentifier || algorithmIdentifier.tag !== TAG_SEQUENCE) return null;

  const oidTlv = readTlv(der, algorithmIdentifier.start);
  if (!oidTlv || oidTlv.tag !== TAG_OID) return null;

  const oid = decodeOid(der.subarray(oidTlv.start, oidTlv.end));
  if (!oid) return null;

  const known = SIGNATURE_ALGORITHMS[oid];
  return { oid, name: known?.name ?? null, hash: known?.hash ?? null };
}
