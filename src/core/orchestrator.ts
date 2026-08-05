import { randomUUID } from 'node:crypto';
import pLimit from 'p-limit';
import type { Analyzer, AnalyzerResult, ScanConfig, ScanContext, ScanReport } from './types';
import { analyzersForPhase, ANALYZERS } from './registry';
import { createScanContext } from './scan-context';
import { ENGINE_VERSION } from './config';
import { errorCodeOf, errorMessageOf } from './errors';
import { computeOverall } from '@/scoring/score';
import { gradeFor } from '@/scoring/grade';
import { notices, prioritise } from '@/scoring/prioritise';
import type { NormalisedDomain } from '@/lib/domain';
import type { ScanEvent } from '@/schemas/scan-event';

/**
 * O orquestrador e um ASYNC GENERATOR. Essa escolha e o que torna o streaming
 * trivial: a rota da API so precisa iterar e serializar cada evento, sem
 * registro de jobs, sem estado compartilhado entre instancias serverless.
 */

/** Envolve o analisador para que uma excecao vire status 'error', nunca derrube o scan. */
async function runSafely(analyzer: Analyzer, ctx: ScanContext): Promise<AnalyzerResult> {
  const startedAt = Date.now();
  try {
    return await analyzer.run(ctx);
  } catch (err) {
    return {
      id: analyzer.id,
      category: analyzer.category,
      status: 'error',
      score: null,
      findings: [],
      data: null,
      error: { code: errorCodeOf(err), message: errorMessageOf(err) },
      durationMs: Date.now() - startedAt,
    };
  }
}

export async function* runScan(
  domain: NormalisedDomain,
  config: ScanConfig,
  signal: AbortSignal,
): AsyncGenerator<ScanEvent, void, void> {
  const scanId = randomUUID();
  const startedAt = new Date();
  const handle = createScanContext(domain, config, signal);
  const { ctx, results } = handle;

  yield {
    type: 'started',
    scanId,
    domain: domain.ascii,
    displayDomain: domain.display,
    registrableDomain: domain.registrable,
    startedAt: startedAt.toISOString(),
    analyzers: ANALYZERS.map((a) => ({
      id: a.id,
      category: a.category,
      labelKey: a.labelKey,
    })),
  };

  try {
    for (const phase of [0, 1] as const) {
      const analyzers = analyzersForPhase(phase);
      if (analyzers.length === 0) continue;

      const limit = pLimit(config.concurrency);
      const pending = new Map<string, Promise<AnalyzerResult>>();

      for (const analyzer of analyzers) {
        pending.set(
          analyzer.id,
          limit(async () => {
            const result = await runSafely(analyzer, ctx);
            results.set(analyzer.id, result);
            return result;
          }),
        );
      }

      for (const analyzer of analyzers) {
        yield { type: 'analyzer:start', id: analyzer.id, labelKey: analyzer.labelKey };
      }

      // Emite cada resultado assim que fica pronto, em vez de esperar a fase
      // inteira. E o que faz o progresso ao vivo ser real e nao teatro.
      const remaining = new Map(pending);
      while (remaining.size > 0) {
        const entries = [...remaining.entries()];
        const settled = await Promise.race(
          entries.map(async ([id, promise]) => ({ id, result: await promise })),
        );
        remaining.delete(settled.id);
        yield { type: 'analyzer:done', result: settled.result };
      }
    }

    const all = [...results.values()];
    const overall = computeOverall(all);
    const finishedAt = new Date();

    const report: ScanReport = {
      scanId,
      domain: domain.ascii,
      displayDomain: domain.display,
      registrableDomain: domain.registrable,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      overallScore: overall.value,
      grade: overall.value === null ? null : gradeFor(overall.value).grade,
      categories: overall.categories,
      results: all,
      recommendations: prioritise(all),
      notices: notices(all),
      engineVersion: ENGINE_VERSION,
    };

    yield { type: 'summary', report: report };
  } finally {
    await handle.dispose();
  }
}
