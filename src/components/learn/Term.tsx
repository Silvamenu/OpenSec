'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ConceptId } from '@/knowledge/concepts';
import { cn } from '@/lib/cn';
import { useGlossary } from './GlossaryProvider';

/**
 * Termo do glossario.
 *
 * Interacoes:
 *   - hover / foco  -> popover com definicao curta + nota contextual
 *   - Ctrl+clique   -> adiciona a bandeja de comparacao
 *   - botao no popover -> mesma acao, acessivel por teclado
 *
 * O Ctrl+clique sozinho nao seria descobrivel nem acessivel. Ele e o caminho
 * rapido, nunca o unico: o popover sempre traz "Comparar com…", e a bandeja
 * aparece assim que o primeiro termo e escolhido.
 */
export function Term(props: { concept: ConceptId; children: React.ReactNode }) {
  const glossary = useGlossary();
  const locale = useLocale();
  const t = useTranslations('glossary');
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popoverId = useId();

  // Sem provider (ex.: texto estatico fora do relatorio) o termo vira texto puro.
  if (!glossary) return <>{props.children}</>;

  const entry = glossary.entries[props.concept];
  if (!entry) return <>{props.children}</>;

  const note = glossary.notes[props.concept];
  const selected = glossary.isSelected(props.concept);

  const cancelClose = (): void => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const scheduleClose = (): void => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  return (
    <span className="relative inline-block">
      <button
        type="button"
        className={cn('term bg-transparent p-0 text-left font-inherit')}
        data-open={open ? 'true' : 'false'}
        data-selected={selected ? 'true' : 'false'}
        aria-describedby={open ? popoverId : undefined}
        aria-expanded={open}
        onMouseEnter={() => {
          cancelClose();
          setOpen(true);
        }}
        onMouseLeave={scheduleClose}
        onFocus={() => setOpen(true)}
        onBlur={scheduleClose}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            glossary.toggleSelection(props.concept);
            return;
          }
          setOpen((v) => !v);
        }}
      >
        {props.children}
      </button>

      {open && (
        <span
          id={popoverId}
          role="tooltip"
          className="border-border bg-surface absolute top-full left-0 z-50 mt-2 block w-80 rounded-lg border p-3 text-sm shadow-lg"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        >
          <span className="text-fg block font-medium">{entry.term}</span>
          <span className="text-fg-muted mt-1 block leading-relaxed">{entry.short}</span>

          {note && (
            <span
              className={cn(
                'mt-2 block rounded border-l-2 py-1 pl-2 text-xs leading-relaxed',
                note.tone === 'ok' && 'border-ok text-ok',
                note.tone === 'warn' && 'border-warn text-warn',
                note.tone === 'fail' && 'border-fail text-fail',
                note.tone === 'unknown' && 'border-border-strong text-fg-subtle',
              )}
            >
              {note.text}
            </span>
          )}

          <span className="mt-3 flex items-center gap-3 text-xs">
            <button
              type="button"
              className="text-accent hover:underline"
              onClick={() => glossary.toggleSelection(props.concept)}
            >
              {selected ? t('clear') : t('compare')}
            </button>
            <Link
              href={`/${locale}/aprender/${props.concept}`}
              className="text-fg-subtle hover:text-fg transition-colors"
            >
              {t('readMore')} →
            </Link>
          </span>
        </span>
      )}
    </span>
  );
}
