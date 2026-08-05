import type { ConceptId } from './concepts';
import { RELATIONS, type ConceptRelation } from './relations';
import type { RelationKind } from './types';

/**
 * Busca de caminho no grafo de conceitos.
 *
 * Alimenta o Ctrl+clique: dados dois conceitos, ou existe uma aresta direta, ou
 * existe um caminho curto que explica a relacao indireta, ou nao ha relacao
 * conhecida — e nesse ultimo caso dizemos isso, em vez de inventar.
 */

export const MAX_PATH_DEPTH = 3;

export interface PathStep {
  from: ConceptId;
  to: ConceptId;
  kind: RelationKind;
  /**
   * True quando percorremos a aresta ao contrario do sentido autorado.
   * A UI usa isso para inverter a seta e o texto ("<-e mitigado por-").
   */
  reversed: boolean;
}

export type CorrelationResult =
  | { kind: 'direct'; steps: [PathStep] }
  | { kind: 'indirect'; steps: PathStep[] }
  | { kind: 'none' };

interface AdjacencyEntry {
  neighbour: ConceptId;
  relation: ConceptRelation;
  reversed: boolean;
}

let adjacencyCache: Map<ConceptId, AdjacencyEntry[]> | null = null;

/** Grafo nao-direcionado: cada aresta autorada e navegavel nos dois sentidos. */
function adjacency(): Map<ConceptId, AdjacencyEntry[]> {
  if (adjacencyCache) return adjacencyCache;

  const map = new Map<ConceptId, AdjacencyEntry[]>();
  const push = (key: ConceptId, entry: AdjacencyEntry): void => {
    const list = map.get(key);
    if (list) list.push(entry);
    else map.set(key, [entry]);
  };

  for (const relation of RELATIONS) {
    push(relation.from, { neighbour: relation.to, relation, reversed: false });
    push(relation.to, { neighbour: relation.from, relation, reversed: true });
  }

  adjacencyCache = map;
  return map;
}

export function neighboursOf(concept: ConceptId): AdjacencyEntry[] {
  return adjacency().get(concept) ?? [];
}

function toStep(entry: AdjacencyEntry): PathStep {
  const { relation, reversed } = entry;
  return { from: relation.from, to: relation.to, kind: relation.kind, reversed };
}

/**
 * Correlaciona dois conceitos.
 *
 * BFS nao-direcionada, limitada a MAX_PATH_DEPTH saltos. O limite existe porque
 * um caminho de 4+ saltos deixa de ser uma explicacao e vira sofisma — a
 * relacao fica tao indireta que afirma-la seria enganoso.
 */
export function correlate(a: ConceptId, b: ConceptId): CorrelationResult {
  if (a === b) return { kind: 'none' };

  const graph = adjacency();

  // Aresta direta primeiro: e o caso comum e merece resposta dedicada.
  for (const entry of graph.get(a) ?? []) {
    if (entry.neighbour === b) return { kind: 'direct', steps: [toStep(entry)] };
  }

  const visited = new Set<ConceptId>([a]);
  let frontier: Array<{ node: ConceptId; path: PathStep[] }> = [{ node: a, path: [] }];

  for (let depth = 0; depth < MAX_PATH_DEPTH; depth++) {
    const next: Array<{ node: ConceptId; path: PathStep[] }> = [];

    for (const { node, path } of frontier) {
      for (const entry of graph.get(node) ?? []) {
        if (visited.has(entry.neighbour)) continue;

        const extended = [...path, toStep(entry)];
        if (entry.neighbour === b) {
          return extended.length === 1
            ? { kind: 'direct', steps: [extended[0]!] }
            : { kind: 'indirect', steps: extended };
        }

        visited.add(entry.neighbour);
        next.push({ node: entry.neighbour, path: extended });
      }
    }

    frontier = next;
    if (frontier.length === 0) break;
  }

  return { kind: 'none' };
}

/** Chave estavel para procurar a explicacao de uma aresta em copy/{locale}. */
export function relationKey(step: PathStep): string {
  return `${step.from}:${step.to}`;
}

/** Reseta o cache — usado apenas nos testes. */
export function __resetAdjacencyCache(): void {
  adjacencyCache = null;
}
