'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ConceptId } from '@/knowledge/concepts';
import type { ContextualNote } from '@/knowledge/types';

export interface GlossaryEntry {
  term: string;
  short: string;
}

interface GlossaryValue {
  entries: Record<string, GlossaryEntry>;
  notes: Record<string, ContextualNote>;
  relationCopy: Record<string, string>;
  /** Ate dois conceitos selecionados para comparacao. */
  selection: ConceptId[];
  toggleSelection(id: ConceptId): void;
  clearSelection(): void;
  isSelected(id: ConceptId): boolean;
}

const GlossaryContext = createContext<GlossaryValue | null>(null);

export function GlossaryProvider(props: {
  entries: Record<string, GlossaryEntry>;
  notes?: Record<string, ContextualNote>;
  relationCopy: Record<string, string>;
  children: React.ReactNode;
}) {
  const [selection, setSelection] = useState<ConceptId[]>([]);

  const toggleSelection = useCallback((id: ConceptId) => {
    setSelection((current) => {
      if (current.includes(id)) return current.filter((c) => c !== id);
      // Ao selecionar um terceiro, descarta o mais antigo: o painel compara
      // exatamente dois termos, e travar em dois seria mais irritante que util.
      return current.length >= 2 ? [current[1]!, id] : [...current, id];
    });
  }, []);

  const value = useMemo<GlossaryValue>(
    () => ({
      entries: props.entries,
      notes: props.notes ?? {},
      relationCopy: props.relationCopy,
      selection,
      toggleSelection,
      clearSelection: () => setSelection([]),
      isSelected: (id) => selection.includes(id),
    }),
    [props.entries, props.notes, props.relationCopy, selection, toggleSelection],
  );

  return <GlossaryContext.Provider value={value}>{props.children}</GlossaryContext.Provider>;
}

export function useGlossary(): GlossaryValue | null {
  return useContext(GlossaryContext);
}
