import type { Locale } from '@/i18n/routing';
import { CONCEPT_IDS } from '@/knowledge/concepts';
import { getConceptContent, getRelationExplanation } from '@/knowledge';
import { RELATIONS } from '@/knowledge/relations';
import { relationKey } from '@/knowledge/graph';
import type { GlossaryEntry } from '@/components/learn/GlossaryProvider';

/**
 * Monta o payload do glossario no servidor.
 *
 * Enviamos apenas `term` e `short` — o artigo completo fica na aba Aprender.
 * Isso mantem o bundle do cliente pequeno e ainda leva o usuario para a pagina
 * do conceito quando ele quiser se aprofundar.
 */
export function glossaryEntriesFor(locale: Locale): Record<string, GlossaryEntry> {
  const entries: Record<string, GlossaryEntry> = {};
  for (const id of CONCEPT_IDS) {
    const concept = getConceptContent(id, locale);
    entries[id] = { term: concept.term, short: concept.short };
  }
  return entries;
}

export function relationCopyFor(locale: Locale): Record<string, string> {
  const copy: Record<string, string> = {};
  for (const relation of RELATIONS) {
    const key = relationKey({ ...relation, reversed: false });
    const explanation = getRelationExplanation(key, locale);
    if (explanation) copy[key] = explanation;
  }
  return copy;
}
