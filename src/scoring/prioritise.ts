import type { AnalyzerResult, Finding, Severity } from '@/core/types';
import { FINDING_META } from '@/knowledge/meta';
import { CATEGORY_WEIGHTS } from '@/knowledge/categories';

const SEVERITY_RANK: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 0,
};

const EFFORT_COST: Record<string, number> = {
  trivial: 1,
  easy: 1.5,
  moderate: 2.5,
  involved: 4,
};

/**
 * Ordena as recomendacoes por retorno sobre esforco:
 *
 *     severidade x peso_da_categoria / custo_do_esforco
 *
 * Com isso "adicione um cabecalho" (5 minutos) fica acima de "reemita a cadeia
 * de certificados" (meia hora) quando a severidade e a mesma. Essa ordenacao e
 * o produto: uma PME sem analista precisa saber o que fazer PRIMEIRO, nao
 * receber uma lista alfabetica de problemas.
 */
export function prioritise(results: AnalyzerResult[]): Finding[] {
  const actionable: Array<{ finding: Finding; rank: number }> = [];

  for (const result of results) {
    for (const finding of result.findings) {
      const meta = FINDING_META[finding.id];
      const severityRank = SEVERITY_RANK[finding.severity];
      if (severityRank === 0) continue; // informativos nao viram tarefa

      const categoryWeight = Math.max(1, CATEGORY_WEIGHTS[meta.category]);
      const effortCost = EFFORT_COST[meta.effort] ?? 2;
      actionable.push({
        finding,
        rank: (severityRank * categoryWeight) / effortCost,
      });
    }
  }

  return actionable.sort((a, b) => b.rank - a.rank).map((entry) => entry.finding);
}

/** Findings puramente informativos: exibidos separado, fora da lista de tarefas. */
export function notices(results: AnalyzerResult[]): Finding[] {
  return results.flatMap((r) => r.findings.filter((f) => f.severity === 'info'));
}
