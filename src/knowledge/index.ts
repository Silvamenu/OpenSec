import type { AnalyzerResult, Finding } from '@/core/types';
import type { Locale } from '@/i18n/routing';
import { CONCEPT_META, type ConceptId } from './concepts';
import { FINDING_META, type FindingId } from './meta';
import type { ConceptCopy, ContextualNote, FindingCopy, FindingMeta } from './types';
import { FINDINGS_PT_BR } from './copy/pt-BR/findings';
import { FINDINGS_EN } from './copy/en/findings';
import { CONCEPTS_PT_BR } from './copy/pt-BR/concepts';
import { CONCEPTS_EN } from './copy/en/concepts';
import { RELATIONS_PT_BR } from './copy/pt-BR/relations';
import { RELATIONS_EN } from './copy/en/relations';

/** Ponto unico de acesso ao conteudo: funde metadados com a copia do idioma. */

const FINDING_COPY: Record<Locale, Record<FindingId, FindingCopy>> = {
  'pt-BR': FINDINGS_PT_BR,
  en: FINDINGS_EN,
};

const CONCEPT_COPY: Record<Locale, Record<ConceptId, ConceptCopy>> = {
  'pt-BR': CONCEPTS_PT_BR,
  en: CONCEPTS_EN,
};

const RELATION_COPY: Record<Locale, Record<string, string>> = {
  'pt-BR': RELATIONS_PT_BR,
  en: RELATIONS_EN,
};

export interface ResolvedFinding extends FindingCopy {
  id: FindingId;
  meta: FindingMeta;
}

export function getFindingContent(id: FindingId, locale: Locale): ResolvedFinding {
  return { id, meta: FINDING_META[id], ...FINDING_COPY[locale][id] };
}

export interface ResolvedConcept extends ConceptCopy {
  id: ConceptId;
  category: string;
  level: string;
}

export function getConceptContent(id: ConceptId, locale: Locale): ResolvedConcept {
  return { id, ...CONCEPT_META[id], ...CONCEPT_COPY[locale][id] };
}

export function getRelationExplanation(key: string, locale: Locale): string | null {
  return RELATION_COPY[locale][key] ?? null;
}

/**
 * Interpola {{param}} na copia.
 *
 * Parametros ausentes viram string vazia em vez de deixar "{{days}}" visivel no
 * relatorio — um placeholder cru quebra a confianca mais do que a informacao
 * faltando.
 */
export function renderCopy(
  template: string,
  params: Record<string, string | number> | undefined,
): string {
  if (!params) return template.replace(/\{\{\w+\}\}/g, '');
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(params[key] ?? ''));
}

/**
 * Constroi as notas contextuais do glossario: o que cada conceito significa NO
 * SITE avaliado.
 *
 * E o que diferencia o tooltip do OpenSec de um glossario qualquer. Em vez de
 * apenas "CSP e um cabecalho que...", o usuario le tambem "no seu site, este
 * cabecalho esta ausente".
 */
export function buildContextualNotes(
  results: AnalyzerResult[],
  locale: Locale,
): Map<ConceptId, ContextualNote> {
  const notes = new Map<ConceptId, ContextualNote>();
  const severityRank = { critical: 4, high: 3, medium: 2, low: 1, info: 0 } as const;

  const strongest = new Map<ConceptId, Finding>();
  for (const result of results) {
    for (const finding of result.findings) {
      for (const conceptId of FINDING_META[finding.id].concepts) {
        const existing = strongest.get(conceptId);
        if (!existing || severityRank[finding.severity] > severityRank[existing.severity]) {
          strongest.set(conceptId, finding);
        }
      }
    }
  }

  for (const [conceptId, finding] of strongest) {
    const copy = FINDING_COPY[locale][finding.id];
    const tone = finding.severity === 'info' ? 'unknown' : finding.severity === 'low' ? 'warn' : 'fail';
    const prefix = locale === 'pt-BR' ? 'No seu site: ' : 'On your site: ';
    notes.set(conceptId, { tone, text: prefix + renderCopy(copy.what, finding.params) });
  }

  // Conceitos cobertos por uma categoria que passou sem nenhum finding: dizer
  // explicitamente que esta correto vale tanto quanto apontar o que falta.
  const cleanCategories = new Set(
    results.filter((r) => r.status === 'ok').map((r) => r.category as string),
  );
  for (const conceptId of Object.keys(CONCEPT_META) as ConceptId[]) {
    if (notes.has(conceptId)) continue;
    if (!cleanCategories.has(CONCEPT_META[conceptId].category)) continue;
    notes.set(conceptId, {
      tone: 'ok',
      text:
        locale === 'pt-BR'
          ? 'No seu site: esta categoria foi avaliada e nao apresentou problemas.'
          : 'On your site: this category was evaluated with no problems found.',
    });
  }

  return notes;
}

export { CONCEPT_META, FINDING_META };
export type { ConceptId, FindingId };
