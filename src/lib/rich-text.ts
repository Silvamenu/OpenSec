import { isConceptId, type ConceptId } from '@/knowledge/concepts';

/**
 * Parser da marcacao [[conceito|texto exibido]].
 *
 * Autolink por varredura de sinonimos foi descartado de proposito: casaria
 * dentro de snippets de codigo e de nomes de cabecalho ("Content-Security-Policy"
 * viraria um link no meio de um exemplo de configuracao), gerando ruido. A
 * marcacao explicita e precisa e testavel.
 */

export type RichTextNode =
  | { kind: 'text'; value: string }
  | { kind: 'term'; concept: ConceptId; label: string };

const PATTERN = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/gi;

export function parseRichText(input: string): RichTextNode[] {
  const nodes: RichTextNode[] = [];
  let lastIndex = 0;

  PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = PATTERN.exec(input)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ kind: 'text', value: input.slice(lastIndex, match.index) });
    }

    const rawId = (match[1] ?? '').toLowerCase();
    const label = match[2] ?? match[1] ?? '';

    if (isConceptId(rawId)) {
      nodes.push({ kind: 'term', concept: rawId, label });
    } else {
      // Conceito inexistente: degrada para texto puro em vez de sumir da pagina.
      nodes.push({ kind: 'text', value: label });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    nodes.push({ kind: 'text', value: input.slice(lastIndex) });
  }

  return nodes;
}

/** Remove a marcacao, deixando so o texto. Usado em titulos e metadados. */
export function stripRichText(input: string): string {
  return input.replace(PATTERN, (_full, conceptId: string, label?: string) => label ?? conceptId);
}
