import { z } from 'zod';
import { CATEGORIES } from '@/core/types';

/**
 * Uniao discriminada dos eventos NDJSON, compartilhada entre servidor e cliente.
 *
 * O cliente valida cada linha com safeParse e IGNORA tipos desconhecidos. E o
 * que permite acrescentar eventos na v0.2 sem quebrar uma aba aberta na v0.1.
 */

const categoryEnum = z.enum(CATEGORIES);

const findingSchema = z.object({
  id: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  weight: z.number(),
  params: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  evidence: z.string().optional(),
});

const analyzerResultSchema = z.object({
  id: z.string(),
  category: categoryEnum,
  status: z.enum(['ok', 'warn', 'fail', 'na', 'error']),
  score: z.number().nullable(),
  findings: z.array(findingSchema),
  data: z.unknown(),
  error: z.object({ code: z.string(), message: z.string() }).optional(),
  durationMs: z.number(),
});

const categoryScoreSchema = z.object({
  category: categoryEnum,
  status: z.enum(['ok', 'warn', 'fail', 'na', 'error']),
  score: z.number().nullable(),
  weight: z.number(),
  stars: z.number(),
});

export const scanReportSchema = z.object({
  scanId: z.string(),
  domain: z.string(),
  displayDomain: z.string(),
  registrableDomain: z.string(),
  startedAt: z.string(),
  finishedAt: z.string(),
  durationMs: z.number(),
  overallScore: z.number().nullable(),
  grade: z.enum(['A', 'B', 'C', 'D', 'F']).nullable(),
  categories: z.array(categoryScoreSchema),
  results: z.array(analyzerResultSchema),
  recommendations: z.array(findingSchema),
  notices: z.array(findingSchema),
  engineVersion: z.string(),
});

export const scanEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('started'),
    scanId: z.string(),
    domain: z.string(),
    displayDomain: z.string(),
    registrableDomain: z.string(),
    startedAt: z.string(),
    analyzers: z.array(
      z.object({ id: z.string(), category: categoryEnum, labelKey: z.string() }),
    ),
  }),
  z.object({ type: z.literal('analyzer:start'), id: z.string(), labelKey: z.string() }),
  z.object({ type: z.literal('analyzer:done'), result: analyzerResultSchema }),
  z.object({ type: z.literal('heartbeat'), t: z.number() }),
  z.object({ type: z.literal('summary'), report: scanReportSchema }),
  z.object({
    type: z.literal('error'),
    code: z.string(),
    message: z.string(),
    fatal: z.boolean(),
  }),
]);

export type ScanEvent = z.infer<typeof scanEventSchema>;
export type ScanReportPayload = z.infer<typeof scanReportSchema>;
