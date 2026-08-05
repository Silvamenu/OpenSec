import type { ConceptId } from './concepts';
import type { RelationKind } from './types';

/**
 * Arestas do grafo de conceitos — o que sustenta o Ctrl+clique.
 *
 * A armadilha aqui e combinatoria: correlacionar N conceitos aos pares e O(N^2).
 * Com 30 conceitos sao 435 pares, e escrever isso a mao e inviavel.
 *
 * A saida: autorar APENAS as arestas que existem de verdade (~40 abaixo). Para
 * um par sem aresta direta, graph.ts faz uma busca em largura e monta a cadeia
 * ("CSP -mitiga-> XSS <-possibilitado por- entrada nao sanitizada"). E quando
 * nao ha caminho nenhum, a UI diz que nao ha relacao conhecida em vez de
 * inventar uma — inventar destruiria exatamente a confianca que e o produto.
 */

export interface ConceptRelation {
  from: ConceptId;
  to: ConceptId;
  kind: RelationKind;
}

export const RELATIONS: readonly ConceptRelation[] = [
  // --- HTTPS / TLS ---
  { from: 'https', to: 'tls', kind: 'depends-on' },
  { from: 'https', to: 'mitm', kind: 'mitigates' },
  { from: 'tls', to: 'certificate', kind: 'depends-on' },
  { from: 'tls-1-0', to: 'mitm', kind: 'enables' },
  { from: 'tls-1-0', to: 'tls', kind: 'weakens' },
  { from: 'tls-1-2', to: 'tls-1-0', kind: 'supersedes' },
  { from: 'tls-1-3', to: 'tls-1-2', kind: 'supersedes' },
  { from: 'tls-1-3', to: 'forward-secrecy', kind: 'depends-on' },
  { from: 'forward-secrecy', to: 'mitm', kind: 'mitigates' },
  { from: 'redirect-https', to: 'https', kind: 'complements' },
  { from: 'redirect-https', to: 'mitm', kind: 'mitigates' },

  // --- Certificados ---
  { from: 'certificate', to: 'ca', kind: 'depends-on' },
  { from: 'certificate-chain', to: 'ca', kind: 'depends-on' },
  { from: 'certificate-chain', to: 'certificate', kind: 'complements' },
  { from: 'self-signed', to: 'certificate', kind: 'weakens' },
  { from: 'self-signed', to: 'mitm', kind: 'enables' },
  { from: 'san', to: 'certificate', kind: 'complements' },
  { from: 'sha1', to: 'certificate', kind: 'weakens' },
  { from: 'sha1', to: 'mitm', kind: 'enables' },

  // --- HSTS ---
  { from: 'hsts', to: 'mitm', kind: 'mitigates' },
  { from: 'hsts', to: 'https', kind: 'depends-on' },
  { from: 'hsts', to: 'redirect-https', kind: 'complements' },
  { from: 'preload', to: 'hsts', kind: 'complements' },

  // --- CSP / XSS ---
  { from: 'csp', to: 'xss', kind: 'mitigates' },
  { from: 'unsafe-inline', to: 'csp', kind: 'weakens' },
  { from: 'unsafe-inline', to: 'xss', kind: 'enables' },
  { from: 'nonce', to: 'csp', kind: 'complements' },
  { from: 'nonce', to: 'unsafe-inline', kind: 'supersedes' },
  { from: 'csp', to: 'clickjacking', kind: 'mitigates' },

  // --- Clickjacking ---
  { from: 'x-frame-options', to: 'clickjacking', kind: 'mitigates' },
  { from: 'frame-ancestors', to: 'clickjacking', kind: 'mitigates' },
  { from: 'frame-ancestors', to: 'x-frame-options', kind: 'supersedes' },
  { from: 'frame-ancestors', to: 'csp', kind: 'depends-on' },
  { from: 'x-frame-options', to: 'frame-ancestors', kind: 'confused-with' },

  // --- Sniffing e vazamentos ---
  { from: 'x-content-type-options', to: 'mime-sniffing', kind: 'mitigates' },
  { from: 'mime-sniffing', to: 'xss', kind: 'enables' },
  { from: 'referrer-policy', to: 'xs-leaks', kind: 'mitigates' },
  { from: 'coop', to: 'xs-leaks', kind: 'mitigates' },
  { from: 'coep', to: 'coop', kind: 'complements' },
  { from: 'permissions-policy', to: 'xs-leaks', kind: 'mitigates' },
];
