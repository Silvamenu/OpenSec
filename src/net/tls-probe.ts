import tls from 'node:tls';
import type { CertificateInfo, ProtocolSupport, TlsVersion, TlsVersionResult } from '@/core/types';
import { assertPublicIp } from './guard';
import { parseSignatureAlgorithm } from './der';

/**
 * Sondagem de versoes TLS e leitura da cadeia de certificados.
 *
 * ============================ A PEGADINHA ============================
 * Com OpenSSL 3.x (Node 18+ e node:22-alpine), isto:
 *
 *     tls.connect({ minVersion: 'TLSv1', maxVersion: 'TLSv1' })
 *
 * falha com ERR_SSL_NO_PROTOCOLS_AVAILABLE *localmente*, antes de enviar um
 * unico byte — o security level padrao do OpenSSL (SECLEVEL 1) proibe TLS
 * 1.0/1.1. Uma implementacao ingenua captura esse erro e reporta
 * "TLS 1.0: nao suportado", que e um FALSO NEGATIVO exatamente no achado mais
 * importante deste modulo. Ele nunca dispararia.
 *
 * A correcao e `ciphers: 'DEFAULT@SECLEVEL=0'` nas sondas de 1.0/1.1. Com o
 * SECLEVEL rebaixado a sonda chega ao servidor, e a recusa dele volta como
 * alerta SSL 70 (ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION) — que e a unica evidencia
 * legitima de "o servidor nao aceita esta versao".
 *
 * Por isso distinguimos `unsupported` (o servidor recusou) de `untested` (o
 * nosso OpenSSL recusou). Dizer "nao foi possivel testar" e honesto; dizer
 * "nao suportado" quando nao chegamos a perguntar nao e.
 * =====================================================================
 *
 * Nada e enviado apos o handshake. E exatamente o que qualquer navegador faz ao
 * abrir o site.
 */

export const TLS_VERSIONS: readonly TlsVersion[] = ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'];

/** Erros que significam "o NOSSO stack recusou", nao "o servidor recusou". */
const CLIENT_SIDE_REFUSAL = new Set([
  'ERR_SSL_NO_PROTOCOLS_AVAILABLE',
  'ERR_SSL_UNSUPPORTED_PROTOCOL',
  'ERR_TLS_INVALID_PROTOCOL_VERSION',
  'ERR_SSL_NO_CIPHERS_AVAILABLE',
  'ERR_SSL_LIBRARY_HAS_NO_CIPHERS',
]);

/** Erros que significam "o servidor respondeu que nao aceita esta versao". */
const SERVER_SIDE_REFUSAL = new Set([
  'ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION',
  'ERR_SSL_VERSION_OR_CIPHER_MISMATCH',
  'ERR_SSL_UNEXPECTED_MESSAGE',
  'EPROTO',
]);

/**
 * Um ALERTA de TLS vem, por definicao, do outro lado da conexao: e o servidor
 * dizendo que recusa este handshake. Enumerar os codigos um a um deixa buracos
 * — foi assim que ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE (um servidor sem TLS
 * 1.3) caiu em 'error' e o achado "TLS 1.3 nao habilitado" deixou de disparar,
 * num falso negativo pego na validacao contra a rede real.
 *
 * Casar qualquer ALERT e mais robusto do que a lista: se o alerta chegou, houve
 * resposta do servidor, e "sem resposta" e a unica coisa que justifica 'error'.
 */
export function isServerRefusal(code: string): boolean {
  return SERVER_SIDE_REFUSAL.has(code) || /ALERT/i.test(code);
}

/** Exportado para teste: distingue "o nosso stack recusou" do resto. */
export function isClientRefusal(code: string): boolean {
  return CLIENT_SIDE_REFUSAL.has(code);
}

interface ProbeOptions {
  host: string;
  ip: string;
  timeoutMs: number;
  signal: AbortSignal;
}

interface RawProbeResult {
  support: ProtocolSupport;
  cipher?: string;
  detail?: string;
  socket?: tls.TLSSocket;
}

function connectOnce(
  opts: ProbeOptions,
  version: TlsVersion | null,
  keepSocket: boolean,
): Promise<RawProbeResult> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: RawProbeResult): void => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const connectOpts: tls.ConnectionOptions = {
      host: opts.ip,
      port: 443,
      servername: opts.host,
      // A confianca do certificado e avaliada separadamente. Precisamos
      // completar o handshake mesmo contra certificados invalidos para poder
      // relatar *por que* sao invalidos.
      rejectUnauthorized: false,
      timeout: opts.timeoutMs,
    };

    if (version) {
      connectOpts.minVersion = version;
      connectOpts.maxVersion = version;
      // Ver o bloco de comentario no topo: sem isto, TLS 1.0/1.1 nunca chegam
      // a ser perguntados ao servidor.
      if (version === 'TLSv1' || version === 'TLSv1.1') {
        connectOpts.ciphers = 'DEFAULT@SECLEVEL=0';
      }
    }

    let socket: tls.TLSSocket;
    try {
      socket = tls.connect(connectOpts);
    } catch (err) {
      // Node compilado sem suporte legado lanca SINCRONAMENTE na construcao das
      // opcoes — nao basta ouvir o evento 'error'.
      const code = (err as NodeJS.ErrnoException).code ?? '';
      finish({
        support: CLIENT_SIDE_REFUSAL.has(code) ? 'untested' : 'error',
        detail: code || String(err),
      });
      return;
    }

    const onAbort = (): void => {
      socket.destroy();
      finish({ support: 'error', detail: 'ABORTED' });
    };
    opts.signal.addEventListener('abort', onAbort, { once: true });

    const cleanup = (): void => {
      opts.signal.removeEventListener('abort', onAbort);
    };

    socket.once('secureConnect', () => {
      const negotiated = socket.getProtocol();
      const cipher = socket.getCipher()?.name;
      cleanup();

      if (keepSocket) {
        finish({ support: 'supported', socket, ...(cipher ? { cipher } : {}) });
        return;
      }
      socket.destroy();
      // Um servidor bem-comportado devolve a versao que pedimos. Se devolveu
      // outra, nao podemos afirmar que a pedida e suportada.
      const matches = version === null || negotiated === version;
      finish({
        support: matches ? 'supported' : 'unsupported',
        ...(cipher ? { cipher } : {}),
        ...(negotiated ? { detail: negotiated } : {}),
      });
    });

    socket.once('error', (err: NodeJS.ErrnoException) => {
      cleanup();
      socket.destroy();
      const code = err.code ?? '';

      if (CLIENT_SIDE_REFUSAL.has(code)) {
        finish({ support: 'untested', detail: code });
        return;
      }
      if (isServerRefusal(code)) {
        finish({ support: 'unsupported', detail: code });
        return;
      }
      // Servidores mal-educados derrubam a conexao em vez de mandar o alerta.
      // Tratamos como "nao suportado", mas registramos o codigo real.
      if (code === 'ECONNRESET') {
        finish({ support: 'unsupported', detail: 'ECONNRESET' });
        return;
      }
      finish({ support: 'error', detail: code || err.message });
    });

    socket.once('timeout', () => {
      cleanup();
      socket.destroy();
      finish({ support: 'error', detail: 'TIMEOUT' });
    });
  });
}

export async function probeTlsVersions(opts: ProbeOptions): Promise<TlsVersionResult[]> {
  assertPublicIp(opts.ip);

  const results: TlsVersionResult[] = [];
  for (const version of TLS_VERSIONS) {
    if (opts.signal.aborted) {
      results.push({ version, support: 'error', detail: 'ABORTED' });
      continue;
    }
    const raw = await connectOnce(opts, version, false);
    results.push({
      version,
      support: raw.support,
      ...(raw.cipher ? { cipher: raw.cipher } : {}),
      ...(raw.detail ? { detail: raw.detail } : {}),
    });
  }
  return results;
}

function walkChain(cert: tls.DetailedPeerCertificate): number {
  let depth = 1;
  let current = cert;
  const seen = new Set<string>();
  while (current.issuerCertificate && current.issuerCertificate !== current) {
    const fingerprint = current.issuerCertificate.fingerprint;
    if (seen.has(fingerprint)) break;
    seen.add(fingerprint);
    current = current.issuerCertificate;
    depth += 1;
  }
  return depth;
}

function firstOf(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function parseSans(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith('DNS:'))
    .map((entry) => entry.slice(4).toLowerCase());
}

export async function fetchCertificate(opts: ProbeOptions): Promise<CertificateInfo | null> {
  assertPublicIp(opts.ip);

  const raw = await connectOnce(opts, null, true);
  const socket = raw.socket;
  if (!socket) return null;

  try {
    const peer = socket.getPeerCertificate(true);
    if (!peer || Object.keys(peer).length === 0) return null;

    const validTo = new Date(peer.valid_to);
    const daysUntilExpiry = Math.floor((validTo.getTime() - Date.now()) / 86_400_000);

    // O Node NAO expoe o algoritmo de assinatura em lugar nenhum: nem em
    // getPeerCertificate(), nem em crypto.X509Certificate. Extraimos do DER.
    let signatureAlgorithm: string | null = null;
    let hashAlgorithm: string | null = null;
    if (peer.raw) {
      const parsed = parseSignatureAlgorithm(peer.raw);
      // Certificado exotico ou malformado: seguimos sem o campo, em vez de
      // falhar o scan inteiro por causa de um detalhe informativo.
      signatureAlgorithm = parsed?.name ?? null;
      hashAlgorithm = parsed?.hash ?? null;
    }

    const authorized = socket.authorized;
    const authorizationError = socket.authorizationError
      ? String(socket.authorizationError)
      : null;

    // CN vem como string[] quando o certificado carrega multiplos atributos CN.
    const subjectCN = firstOf(peer.subject?.CN);
    const issuerCN = firstOf(peer.issuer?.CN);
    const chainLength = walkChain(peer);
    const selfSigned =
      chainLength === 1 && subjectCN !== null && issuerCN !== null && subjectCN === issuerCN;

    return {
      subjectCN,
      issuerCN,
      subjectAltNames: parseSans(peer.subjectaltname),
      validFrom: peer.valid_from,
      validTo: peer.valid_to,
      daysUntilExpiry,
      serialNumber: peer.serialNumber ?? '',
      chainLength,
      authorized,
      authorizationError,
      signatureAlgorithm,
      hashAlgorithm,
      keyType: peer.asn1Curve ? 'EC' : peer.modulus ? 'RSA' : null,
      keyBits: typeof peer.bits === 'number' ? peer.bits : null,
      selfSigned,
    };
  } finally {
    socket.destroy();
  }
}
