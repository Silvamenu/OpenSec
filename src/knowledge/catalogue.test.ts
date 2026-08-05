import { describe, expect, it } from 'vitest';
import { FINDING_IDS, FINDING_META } from './meta';
import { CONCEPT_IDS, isConceptId } from './concepts';
import { FINDINGS_PT_BR } from './copy/pt-BR/findings';
import { FINDINGS_EN } from './copy/en/findings';
import { CONCEPTS_PT_BR } from './copy/pt-BR/concepts';
import { CONCEPTS_EN } from './copy/en/concepts';
import { renderCopy } from './index';
import { parseRichText } from '@/lib/rich-text';

/**
 * Integridade do catalogo.
 *
 * O `satisfies` ja garante em tempo de compilacao que nenhuma chave falta. Estes
 * testes cobrem o que o tipo nao alcanca: texto vazio, link quebrado,
 * placeholder sem parametro e marcacao apontando para conceito inexistente.
 */

const LOCALES = [
  ['pt-BR', FINDINGS_PT_BR, CONCEPTS_PT_BR],
  ['en', FINDINGS_EN, CONCEPTS_EN],
] as const;

describe.each(LOCALES)('catalogo de findings (%s)', (_locale, findings) => {
  it('todo finding tem titulo, descricao, impacto e correcao nao vazios', () => {
    for (const id of FINDING_IDS) {
      const copy = findings[id];
      expect(copy.title.trim().length, `${id}.title`).toBeGreaterThan(0);
      expect(copy.what.trim().length, `${id}.what`).toBeGreaterThan(0);
      expect(copy.impact.trim().length, `${id}.impact`).toBeGreaterThan(10);
      expect(copy.howToFix.trim().length, `${id}.howToFix`).toBeGreaterThan(0);
    }
  });

  it('todos os links de documentacao usam HTTPS', () => {
    for (const id of FINDING_IDS) {
      for (const doc of findings[id].docs) {
        expect(doc.url.startsWith('https://'), `${id}: ${doc.url}`).toBe(true);
        expect(doc.label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('findings acionaveis trazem ao menos um link de documentacao', () => {
    for (const id of FINDING_IDS) {
      if (FINDING_META[id].defaultSeverity === 'info') continue;
      expect(findings[id].docs.length, `${id} sem documentacao`).toBeGreaterThan(0);
    }
  });

  // Um placeholder cru visivel no relatorio quebra a confianca mais do que a
  // informacao faltando.
  it('nenhuma marcacao {{param}} sobra quando os parametros sao fornecidos', () => {
    for (const id of FINDING_IDS) {
      const copy = findings[id];
      const params = { days: 1, cipher: 'X', versions: 'X', value: 'X', domain: 'X',
        algorithm: 'X', bits: 1, maxAge: 1, source: 'X', status: 1, provider: 'X', chainLength: 1 };
      for (const field of [copy.title, copy.what, copy.impact, copy.howToFix]) {
        expect(renderCopy(field, params), `${id}`).not.toMatch(/\{\{/);
      }
    }
  });

  it('toda marcacao de conceito aponta para um conceito existente', () => {
    for (const id of FINDING_IDS) {
      const copy = findings[id];
      for (const field of [copy.impact, copy.howToFix, copy.what]) {
        for (const node of parseRichText(field)) {
          if (node.kind === 'term') {
            expect(isConceptId(node.concept), `${id} -> ${node.concept}`).toBe(true);
          }
        }
      }
    }
  });
});

describe.each(LOCALES)('catalogo de conceitos (%s)', (_locale, _findings, concepts) => {
  it('todo conceito tem termo, resumo e artigo', () => {
    for (const id of CONCEPT_IDS) {
      const copy = concepts[id];
      expect(copy.term.trim().length, `${id}.term`).toBeGreaterThan(0);
      expect(copy.short.trim().length, `${id}.short`).toBeGreaterThan(20);
      expect(copy.full.trim().length, `${id}.full`).toBeGreaterThan(50);
    }
  });

  it('todos os recursos externos usam HTTPS', () => {
    for (const id of CONCEPT_IDS) {
      for (const resource of concepts[id].resources) {
        expect(resource.url.startsWith('https://'), `${id}: ${resource.url}`).toBe(true);
      }
    }
  });

  it('a marcacao dentro dos artigos aponta para conceitos existentes', () => {
    for (const id of CONCEPT_IDS) {
      for (const node of parseRichText(concepts[id].full)) {
        if (node.kind === 'term') {
          expect(isConceptId(node.concept), `${id} -> ${node.concept}`).toBe(true);
        }
      }
    }
  });
});

describe('metadados dos findings', () => {
  it('conceitos referenciados existem', () => {
    for (const id of FINDING_IDS) {
      for (const concept of FINDING_META[id].concepts) {
        expect(isConceptId(concept), `${id} -> ${concept}`).toBe(true);
      }
    }
  });

  it('findings informativos nao descontam pontos', () => {
    for (const id of FINDING_IDS) {
      const meta = FINDING_META[id];
      if (meta.defaultSeverity === 'info') {
        expect(meta.defaultWeight, `${id} informativo com peso`).toBe(0);
      } else {
        expect(meta.defaultWeight, `${id} acionavel sem peso`).toBeGreaterThan(0);
      }
    }
  });

  it('estrelas de impacto ficam entre 1 e 5', () => {
    for (const id of FINDING_IDS) {
      expect(FINDING_META[id].impactStars).toBeGreaterThanOrEqual(1);
      expect(FINDING_META[id].impactStars).toBeLessThanOrEqual(5);
    }
  });
});
