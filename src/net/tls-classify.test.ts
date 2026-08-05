import { describe, expect, it } from 'vitest';
import { isClientRefusal, isServerRefusal } from './tls-probe';

/**
 * A distincao central da sondagem de TLS: "o servidor recusou" e "o NOSSO
 * OpenSSL recusou" produzem relatorios opostos. Confundir os dois gera falso
 * negativo — que e o pior erro que este produto pode cometer.
 */
describe('classificacao de erro do handshake', () => {
  // Recusa do servidor: houve resposta, entao a versao realmente nao e aceita.
  it.each([
    'ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION',
    'ERR_SSL_VERSION_OR_CIPHER_MISMATCH',
    'ERR_SSL_UNEXPECTED_MESSAGE',
    'EPROTO',
    // Pego na validacao contra a rede real: um servidor sem TLS 1.3 responde
    // com este alerta. Antes caia em 'error' e o achado nao disparava.
    'ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE',
    'ERR_SSL_TLSV1_ALERT_INSUFFICIENT_SECURITY',
    'ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE',
  ])('%s conta como recusa do servidor', (code) => {
    expect(isServerRefusal(code)).toBe(true);
  });

  // Recusa do proprio cliente: nao chegamos a perguntar, entao a resposta
  // honesta e "nao foi possivel testar".
  it.each([
    'ERR_SSL_NO_PROTOCOLS_AVAILABLE',
    'ERR_SSL_UNSUPPORTED_PROTOCOL',
    'ERR_TLS_INVALID_PROTOCOL_VERSION',
    'ERR_SSL_NO_CIPHERS_AVAILABLE',
    'ERR_SSL_LIBRARY_HAS_NO_CIPHERS',
  ])('%s conta como recusa do nosso stack', (code) => {
    expect(isClientRefusal(code)).toBe(true);
    // Critico: nao pode ser lido como recusa do servidor, ou viraria uma
    // afirmacao sobre o alvo que nunca medimos.
    expect(isServerRefusal(code)).toBe(false);
  });

  it.each(['ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'TIMEOUT', ''])(
    '%s nao e recusa de nenhum dos lados',
    (code) => {
      expect(isServerRefusal(code)).toBe(false);
      expect(isClientRefusal(code)).toBe(false);
    },
  );

  it('as duas classificacoes sao mutuamente exclusivas', () => {
    const codes = [
      'ERR_SSL_NO_PROTOCOLS_AVAILABLE',
      'ERR_SSL_SSL/TLS_ALERT_HANDSHAKE_FAILURE',
      'ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION',
      'ERR_SSL_UNSUPPORTED_PROTOCOL',
      'ECONNRESET',
    ];
    for (const code of codes) {
      expect(isServerRefusal(code) && isClientRefusal(code), code).toBe(false);
    }
  });
});
