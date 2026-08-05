import type { Category, Effort, Severity } from '@/core/types';

/**
 * Modelo de conteudo do OpenSec.
 *
 * O diferencial do projeto e explicar. Por isso o conteudo e cidadao de
 * primeira classe: tres camadas, uma alimentando a outra.
 *
 *   1. Finding  — o que foi detectado no site
 *   2. Concept  — o que aquilo significa (glossario + aba Aprender)
 *   3. Relation — como dois conceitos se correlacionam (o Ctrl+clique)
 *
 * Metadados (peso, severidade, arestas do grafo) sao independentes de idioma e
 * vivem em meta.ts / concepts.ts / relations.ts. Toda a prosa vive em
 * copy/{locale}/, chaveada pelos mesmos IDs.
 */

export interface FindingMeta {
  category: Category;
  defaultSeverity: Severity;
  /** Pontos descontados da nota da categoria. */
  defaultWeight: number;
  /** 1-5, exibido como estrelas no card de recomendacao. */
  impactStars: 1 | 2 | 3 | 4 | 5;
  effort: Effort;
  estimatedMinutes: number;
  /** Conceitos do glossario que este finding toca. */
  concepts: readonly string[];
  fixSnippet?: { lang: 'http' | 'nginx' | 'apache' | 'dns' | 'text'; code: string };
}

export interface DocLink {
  label: string;
  url: string;
}

export interface FindingCopy {
  /** Titulo curto para tabelas. Aceita interpolacao {{param}}. */
  title: string;
  /** O que observamos, uma frase. */
  what: string;
  /**
   * Por que importa, em linguagem simples para quem nao e tecnico.
   * Pode conter marcacao de conceito: [[csp|Content Security Policy]].
   */
  impact: string;
  /** Como corrigir, em prosa. */
  howToFix: string;
  docs: DocLink[];
}

export type ResourceKind = 'article' | 'video' | 'spec';

export interface ConceptCopy {
  term: string;
  /** Sinonimos usados na busca da aba Aprender. */
  aliases: string[];
  /** Uma ou duas frases — e o que aparece no tooltip. */
  short: string;
  /** Corpo do artigo da aba Aprender. Aceita marcacao de conceito. */
  full: string;
  example?: string;
  /**
   * Nao produzimos video. Estes sao links externos curados, sempre marcados
   * como externos na UI.
   */
  resources: Array<{ kind: ResourceKind; url: string; label: string }>;
}

export type RelationKind =
  | 'mitigates' // CSP mitiga XSS
  | 'enables' // TLS 1.0 possibilita MITM
  | 'depends-on' // DMARC depende de SPF e DKIM
  | 'supersedes' // frame-ancestors supersede X-Frame-Options
  | 'weakens' // 'unsafe-inline' enfraquece CSP
  | 'complements' // HSTS complementa o redirect HTTP->HTTPS
  | 'confused-with'; // SPF e confundido com DKIM

export interface Relation {
  from: string;
  to: string;
  kind: RelationKind;
}

/** Nota contextual: o que este conceito significa NO SITE que foi avaliado. */
export interface ContextualNote {
  tone: 'ok' | 'warn' | 'fail' | 'unknown';
  /** Ex.: "No seu site, este cabecalho esta ausente." */
  text: string;
}
