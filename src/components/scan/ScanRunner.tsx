'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { AnalyzerResult, ScanReport } from '@/core/types';
import type { Locale } from '@/i18n/routing';
import type { ContextualNote } from '@/knowledge/types';
import { buildContextualNotes } from '@/knowledge';
import { readNdjson } from '@/lib/ndjson';
import { ReportView } from '@/components/report/ReportView';
import {
  GlossaryProvider,
  type GlossaryEntry,
} from '@/components/learn/GlossaryProvider';
import { CorrelationPanel } from '@/components/learn/CorrelationPanel';
import { cn } from '@/lib/cn';

type AnalyzerState = 'waiting' | 'running' | 'done' | 'failed';

interface AnalyzerRow {
  id: string;
  labelKey: string;
  state: AnalyzerState;
  score: number | null;
}

/**
 * Consome o stream NDJSON e mostra o progresso ao vivo, trocando para o
 * relatorio completo quando o evento `summary` chega.
 */
export function ScanRunner(props: {
  domain: string;
  glossaryEntries: Record<string, GlossaryEntry>;
  relationCopy: Record<string, string>;
}) {
  const t = useTranslations('scan');
  const tErrors = useTranslations('errors');
  const tAnalyzers = useTranslations('analyzers');
  const locale = useLocale() as Locale;

  const [rows, setRows] = useState<AnalyzerRow[]>([]);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // StrictMode monta duas vezes em desenvolvimento; sem esta guarda o scan
    // dispararia duas requisicoes contra o alvo.
    if (started.current) return;
    started.current = true;

    const abort = new AbortController();

    void (async () => {
      try {
        const res = await fetch('/api/scan', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ domain: props.domain }),
          signal: abort.signal,
        });

        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as
            | { error?: string; reason?: string; retryAfter?: number }
            | null;
          setError(messageForError(body, tErrors));
          return;
        }
        if (!res.body) {
          setError(tErrors('network'));
          return;
        }

        for await (const event of readNdjson(res.body)) {
          switch (event.type) {
            case 'started':
              setRows(
                event.analyzers.map((a) => ({
                  id: a.id,
                  labelKey: a.labelKey,
                  state: 'waiting',
                  score: null,
                })),
              );
              break;

            case 'analyzer:start':
              setRows((current) =>
                current.map((row) => (row.id === event.id ? { ...row, state: 'running' } : row)),
              );
              break;

            case 'analyzer:done': {
              const result = event.result as unknown as AnalyzerResult;
              setRows((current) =>
                current.map((row) =>
                  row.id === result.id
                    ? {
                        ...row,
                        state: result.status === 'error' ? 'failed' : 'done',
                        score: result.score,
                      }
                    : row,
                ),
              );
              break;
            }

            case 'summary':
              setReport(event.report as unknown as ScanReport);
              break;

            case 'error':
              setError(event.message || tErrors('generic'));
              break;

            default:
              break; // heartbeat e eventos futuros desconhecidos
          }
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setError(tErrors('network'));
      }
    })();

    return () => abort.abort();
  }, [props.domain, tErrors]);

  const notes: Record<string, ContextualNote> = report
    ? Object.fromEntries(buildContextualNotes(report.results, locale))
    : {};

  if (error) {
    return (
      <div className="border-fail/40 bg-fail/5 rounded-xl border p-6">
        <h2 className="text-fail font-medium">{t('error')}</h2>
        <p className="text-fg-muted mt-2 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <GlossaryProvider entries={props.glossaryEntries} notes={notes} relationCopy={props.relationCopy}>
      {report ? (
        <>
          <ReportView report={report} />
          <CorrelationPanel />
        </>
      ) : (
        <div className="border-border bg-surface/30 rounded-xl border p-6">
          <h1 className="text-fg text-lg font-medium tracking-tight">
            {t('title', { domain: props.domain })}
          </h1>
          <ul className="mt-5 space-y-2">
            {rows.length === 0 && <li className="text-fg-subtle text-sm">{t('running')}…</li>}
            {rows.map((row) => (
              <li key={row.id} className="flex items-center gap-3 text-sm">
                <span
                  className={cn(
                    'inline-block size-1.5 rounded-full',
                    row.state === 'waiting' && 'bg-fg-subtle',
                    row.state === 'running' && 'bg-accent animate-pulse',
                    row.state === 'done' && 'bg-ok',
                    row.state === 'failed' && 'bg-fail',
                  )}
                  aria-hidden
                />
                <span className="text-fg-muted flex-1">
                  {tAnalyzers(row.labelKey.replace('analyzers.', ''))}
                </span>
                <span className="text-fg-subtle font-mono text-xs tabular-nums">
                  {row.state === 'done' && row.score !== null ? row.score : t(row.state)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlossaryProvider>
  );
}

function messageForError(
  body: { error?: string; reason?: string; retryAfter?: number } | null,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  if (!body?.error) return t('generic');
  if (body.error === 'invalid_domain' && body.reason) {
    return t(`reasons.${body.reason}`);
  }
  if (body.error === 'rate_limited' || body.error === 'domain_cooldown') {
    return t(body.error, { seconds: body.retryAfter ?? 60 });
  }
  return t(body.error);
}
