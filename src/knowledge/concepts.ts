import type { Category } from '@/core/types';

/**
 * Conceitos do glossario da v0.1 — HTTPS, TLS, certificados e cabecalhos.
 *
 * Um conceito serve QUATRO superficies com o mesmo dado:
 *   - o tooltip do glossario (campo `short`)
 *   - o artigo da aba Aprender (campo `full`)
 *   - o "veja tambem" (vizinhos no grafo)
 *   - os nos do painel de correlacao (Ctrl+clique)
 *
 * Cresce junto com cada modulo novo, em vez de virar um mutirao depois.
 */

export const CONCEPT_META = {
  https: { category: 'tls', level: 'basic' },
  tls: { category: 'tls', level: 'basic' },
  'tls-1-0': { category: 'tls', level: 'intermediate' },
  'tls-1-2': { category: 'tls', level: 'intermediate' },
  'tls-1-3': { category: 'tls', level: 'intermediate' },
  'forward-secrecy': { category: 'tls', level: 'advanced' },
  mitm: { category: 'tls', level: 'basic' },
  'redirect-https': { category: 'tls', level: 'basic' },

  certificate: { category: 'certificate', level: 'basic' },
  'certificate-chain': { category: 'certificate', level: 'intermediate' },
  ca: { category: 'certificate', level: 'basic' },
  'self-signed': { category: 'certificate', level: 'intermediate' },
  san: { category: 'certificate', level: 'intermediate' },
  sha1: { category: 'certificate', level: 'advanced' },

  hsts: { category: 'headers', level: 'basic' },
  preload: { category: 'headers', level: 'advanced' },
  csp: { category: 'headers', level: 'basic' },
  'unsafe-inline': { category: 'headers', level: 'intermediate' },
  nonce: { category: 'headers', level: 'advanced' },
  xss: { category: 'headers', level: 'basic' },
  clickjacking: { category: 'headers', level: 'basic' },
  'x-frame-options': { category: 'headers', level: 'basic' },
  'frame-ancestors': { category: 'headers', level: 'intermediate' },
  'mime-sniffing': { category: 'headers', level: 'intermediate' },
  'x-content-type-options': { category: 'headers', level: 'basic' },
  'referrer-policy': { category: 'headers', level: 'basic' },
  'permissions-policy': { category: 'headers', level: 'intermediate' },
  coop: { category: 'headers', level: 'advanced' },
  coep: { category: 'headers', level: 'advanced' },
  'xs-leaks': { category: 'headers', level: 'advanced' },
} as const satisfies Record<string, { category: Category; level: ConceptLevel }>;

export type ConceptLevel = 'basic' | 'intermediate' | 'advanced';
export type ConceptId = keyof typeof CONCEPT_META;

export const CONCEPT_IDS = Object.keys(CONCEPT_META) as ConceptId[];

export function isConceptId(value: string): value is ConceptId {
  return Object.hasOwn(CONCEPT_META, value);
}

export function conceptsByCategory(category: Category): ConceptId[] {
  return CONCEPT_IDS.filter((id) => CONCEPT_META[id].category === category);
}
