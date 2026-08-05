import { describe, expect, it } from 'vitest';
import { parseSignatureAlgorithm } from './der';

/**
 * O parser DER existe porque o Node nao expoe o algoritmo de assinatura em
 * lugar nenhum. Estes testes usam certificados REAIS (gerados com openssl e
 * embutidos como base64) em vez de bytes inventados — se o parser quebrar num
 * certificado de verdade, o teste pega.
 */

// openssl req -x509 -newkey rsa:2048 -sha256 -subj "/CN=opensec.test"
const RSA_SHA256_CERT =
  'MIIDDzCCAfegAwIBAgIUI46MCA7PQVDCOt0dIOvDyI8LqzAwDQYJKoZIhvcNAQELBQAwFzEVMBMGA1UEAwwMb3BlbnNlYy50' +
  'ZXN0MB4XDTI2MDgwNTAyMDMzMVoXDTI2MDgwNjAyMDMzMVowFzEVMBMGA1UEAwwMb3BlbnNlYy50ZXN0MIIBIjANBgkqhkiG' +
  '9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvuOKMp2DVspNNBUoPTWDBNmeA6s6OK9oHrpyoMq45847vkc18u4P1+c5VbZh/1S+I2Cx' +
  'A9r+GiTmmAxqWPqomsUEwiRR479ANX0RH338ukMhGlkzmWIoN8YxSXwg9uJY+WCU4Vys/Iv1CDYU4dZIOnN1mSRTes++FVKG' +
  'A+EYeWfJH1UsN+kFymT1c7kxQE3Ay7hQnzZJt2zXcg8QqBPm3L4UD3QO4KUWVySitXegpHduUoSWNVENyRSuPIzIGER+kpfc' +
  'v9Zv1T1UtDLuIGOM8rtPEY8lElF7QQ8dUXafaJ4eDNVUfAaBRZnL5cswOkcfZEfU1tEFDdCkp7Si8NOZZQIDAQABo1MwUTAd' +
  'BgNVHQ4EFgQUyq7omWPi1zD5ZRUcWzEV5M6DE+IwHwYDVR0jBBgwFoAUyq7omWPi1zD5ZRUcWzEV5M6DE+IwDwYDVR0TAQH/' +
  'BAUwAwEB/zANBgkqhkiG9w0BAQsFAAOCAQEAlM0gGrIK4CfE/T7B/DfC1uuYqM9rlx88GGjmk8yAsKgBpVEbxYz4v/iVvFO6' +
  'hgJ39lr8Z06nQEJIGnexBzG/hwJpP1TpYfqSaLsiwx8KlSrfCBi00dNsJ/PRXSJeFivX2ohc38RxiZ/MysbbdutC/casgwSS' +
  'FIMSB17c5UH2bUyR0zMn965vHcmoJc5IQNy6qwcrvb6ovyhdfLprMBKLj51rMIzjyPNPQyTjzrizAYiMjzCd2A8lUvNnWwzi' +
  '/ieQIvENbQwXj7ui7x6KTZ7fEVLiQZnjfv22B/sMau0UxYgDEYku8kx9xqSidyfdCtuzyXzmz0osMGaYEnvCBd7SHg==';

// openssl req -x509 -key <prime256v1> -sha256 -subj "/CN=opensec.test"
const EC_SHA256_CERT =
  'MIIBgzCCASmgAwIBAgIUMaxlDl8B7tFykSJ/peyuo2uFAeQwCgYIKoZIzj0EAwIwFzEVMBMGA1UEAwwMb3BlbnNlYy50ZXN0' +
  'MB4XDTI2MDgwNTAyMDMzMVoXDTI2MDgwNjAyMDMzMVowFzEVMBMGA1UEAwwMb3BlbnNlYy50ZXN0MFkwEwYHKoZIzj0CAQYI' +
  'KoZIzj0DAQcDQgAEdKJiPR76ItXXDOvDl2NztQHebiNcTIf3FeFwUsg+Sz6SA2FkRDqFaWxADcsqwmG7DRUABGfLYUDPvjvw' +
  'IXBfEqNTMFEwHQYDVR0OBBYEFNDQbG7SIpjKekacn2XikbN4K/6KMB8GA1UdIwQYMBaAFNDQbG7SIpjKekacn2XikbN4K/6K' +
  'MA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDSAAwRQIhAKUtX4U54TibES2NFT1gYpDRGJjfpqy1lpyUp7hXQy2wAiBg' +
  'yo3j8CzT4krBJFeuZkqPsWXxuN5xhTPLEhEf9813wA==';

const der = (base64: string): Uint8Array => Uint8Array.from(Buffer.from(base64, 'base64'));

describe('parseSignatureAlgorithm', () => {
  it('extrai RSA + SHA-256 de um certificado real', () => {
    const result = parseSignatureAlgorithm(der(RSA_SHA256_CERT));
    expect(result?.name).toBe('RSA');
    expect(result?.hash).toBe('SHA-256');
    expect(result?.oid).toBe('1.2.840.113549.1.1.11');
  });

  it('extrai ECDSA + SHA-256 de um certificado real', () => {
    const result = parseSignatureAlgorithm(der(EC_SHA256_CERT));
    expect(result?.name).toBe('ECDSA');
    expect(result?.hash).toBe('SHA-256');
    expect(result?.oid).toBe('1.2.840.10045.4.3.2');
  });

  it('devolve o OID mesmo quando o algoritmo e desconhecido', () => {
    // SEQUENCE { SEQUENCE {}, SEQUENCE { OID 1.2.3.4 } }
    const bytes = new Uint8Array([
      0x30, 0x09, // Certificate SEQUENCE
      0x30, 0x00, // tbsCertificate vazio
      0x30, 0x05, // AlgorithmIdentifier
      0x06, 0x03, 0x2a, 0x03, 0x04, // OID 1.2.3.4
    ]);
    const result = parseSignatureAlgorithm(bytes);
    expect(result?.oid).toBe('1.2.3.4');
    expect(result?.name).toBeNull();
    expect(result?.hash).toBeNull();
  });

  it.each([
    ['vazio', new Uint8Array([])],
    ['curto demais', new Uint8Array([1, 2, 3])],
    ['comprimento maior que o buffer', new Uint8Array([0x30, 0x82, 0xff, 0xff])],
    ['tag errada na raiz', new Uint8Array([0x02, 0x02, 0x30, 0x00])],
  ])('devolve null para entrada invalida (%s)', (_label, bytes) => {
    expect(parseSignatureAlgorithm(bytes)).toBeNull();
  });

  it('nao lanca para bytes aleatorios', () => {
    for (let seed = 0; seed < 50; seed++) {
      const bytes = new Uint8Array(32).map((_, i) => (seed * 31 + i * 17) % 256);
      expect(() => parseSignatureAlgorithm(bytes)).not.toThrow();
    }
  });
});
