import type { Deadline } from './types';

/**
 * Orcamento de tempo do scan.
 *
 * `signalFor(ms)` devolve um signal que aborta no MENOR entre o timeout pedido e
 * o tempo que resta no scan. Sem isso, um analisador com timeout de 8s iniciado
 * faltando 2s para o deadline seguraria a resposta inteira.
 */
export function createDeadline(totalMs: number, parentSignal: AbortSignal): Deadline {
  const startedAt = Date.now();

  const remaining = (): number => Math.max(0, totalMs - (Date.now() - startedAt));

  return {
    remaining,
    expired: () => remaining() <= 0,
    signalFor(ms: number): AbortSignal {
      const budget = Math.max(1, Math.min(ms, remaining()));
      return AbortSignal.any([parentSignal, AbortSignal.timeout(budget)]);
    },
  };
}
