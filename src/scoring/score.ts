import type { AnalyzerResult, Category, CategoryScore } from '@/core/types';
import { CATEGORY_WEIGHTS } from '@/knowledge/categories';

export interface OverallScore {
  value: number | null;
  categories: CategoryScore[];
  /** Categorias deixadas de fora da media, com o motivo. */
  excluded: Array<{ category: Category; reason: 'na' | 'error' }>;
}

export function starsFor(score: number): number {
  return Math.max(1, Math.min(5, Math.ceil(score / 20)));
}

/**
 * Media ponderada com RENORMALIZACAO — o mecanismo central do scoring.
 *
 * Uma categoria com status 'na' (nao aplicavel) ou 'error' (nao medimos) tem
 * score null, sai do numerador E do denominador, e aparece no relatorio como
 * "nao avaliado" com o motivo.
 *
 * E isso que impede as duas distorcoes opostas: um site que nos bloqueou nao e
 * tratado como inseguro, e um site sem cookies nao ganha pontos de graca. O
 * denominador encolhe, entao as categorias restantes passam a pesar
 * proporcionalmente mais.
 */
export function computeOverall(results: AnalyzerResult[]): OverallScore {
  const categories: CategoryScore[] = [];
  const excluded: OverallScore['excluded'] = [];

  let weightedSum = 0;
  let totalWeight = 0;

  for (const result of results) {
    const weight = CATEGORY_WEIGHTS[result.category];
    if (weight <= 0) continue;

    if (result.score === null) {
      excluded.push({
        category: result.category,
        reason: result.status === 'na' ? 'na' : 'error',
      });
      categories.push({
        category: result.category,
        status: result.status,
        score: null,
        weight,
        stars: 0,
      });
      continue;
    }

    weightedSum += result.score * weight;
    totalWeight += weight;
    categories.push({
      category: result.category,
      status: result.status,
      score: result.score,
      weight,
      stars: starsFor(result.score),
    });
  }

  return {
    value: totalWeight === 0 ? null : Math.round(weightedSum / totalWeight),
    categories,
    excluded,
  };
}
