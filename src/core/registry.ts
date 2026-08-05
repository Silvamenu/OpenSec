import type { Analyzer } from './types';
import { tlsAnalyzer } from '@/analyzers/tls';
import { certificateAnalyzer } from '@/analyzers/certificate';
import { headersAnalyzer } from '@/analyzers/headers';

/**
 * Registro de analisadores da v0.1.
 *
 * Adicionar um modulo novo (DNS na v0.2, cookies na v0.3) e acrescentar uma
 * linha aqui e um peso em knowledge/categories.ts. Nada mais precisa mudar:
 * o orquestrador, o streaming e o scoring sao agnosticos de quais analisadores
 * existem.
 */
export const ANALYZERS: readonly Analyzer[] = [
  tlsAnalyzer,
  certificateAnalyzer,
  headersAnalyzer,
];

export function analyzersForPhase(phase: 0 | 1): Analyzer[] {
  return ANALYZERS.filter((a) => a.phase === phase);
}
