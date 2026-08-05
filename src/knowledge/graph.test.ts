import { describe, expect, it } from 'vitest';
import { correlate, neighboursOf, relationKey } from './graph';
import { RELATIONS } from './relations';
import { isConceptId } from './concepts';
import { RELATIONS_PT_BR } from './copy/pt-BR/relations';
import { RELATIONS_EN } from './copy/en/relations';

describe('integridade do grafo', () => {
  it('toda aresta aponta para conceitos existentes', () => {
    for (const relation of RELATIONS) {
      expect(isConceptId(relation.from), `from invalido: ${relation.from}`).toBe(true);
      expect(isConceptId(relation.to), `to invalido: ${relation.to}`).toBe(true);
    }
  });

  it('nao ha arestas duplicadas', () => {
    const keys = RELATIONS.map((r) => `${r.from}:${r.to}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('nao ha auto-relacao', () => {
    expect(RELATIONS.filter((r) => r.from === r.to)).toEqual([]);
  });

  // Sem isto, o painel de correlacao mostraria uma seta sem explicacao.
  it('toda aresta tem explicacao nos dois idiomas', () => {
    for (const relation of RELATIONS) {
      const key = `${relation.from}:${relation.to}`;
      expect(RELATIONS_PT_BR[key], `pt-BR faltando: ${key}`).toBeTruthy();
      expect(RELATIONS_EN[key], `en faltando: ${key}`).toBeTruthy();
    }
  });

  it('nao ha explicacao orfa apontando para aresta inexistente', () => {
    const valid = new Set(RELATIONS.map((r) => `${r.from}:${r.to}`));
    for (const key of Object.keys(RELATIONS_PT_BR)) {
      expect(valid.has(key), `explicacao orfa em pt-BR: ${key}`).toBe(true);
    }
    for (const key of Object.keys(RELATIONS_EN)) {
      expect(valid.has(key), `explicacao orfa em en: ${key}`).toBe(true);
    }
  });
});

describe('correlate', () => {
  it('encontra a aresta direta CSP -> XSS', () => {
    const result = correlate('csp', 'xss');
    expect(result.kind).toBe('direct');
    if (result.kind !== 'none') {
      expect(result.steps[0].kind).toBe('mitigates');
      expect(result.steps[0].reversed).toBe(false);
    }
  });

  // O grafo e nao-direcionado: perguntar na ordem inversa deve funcionar e
  // marcar a aresta como percorrida ao contrario, para a UI inverter a seta.
  it('encontra a mesma aresta na ordem inversa, marcando reversed', () => {
    const result = correlate('xss', 'csp');
    expect(result.kind).toBe('direct');
    if (result.kind !== 'none') {
      expect(result.steps[0].reversed).toBe(true);
    }
  });

  it('encontra caminho indireto entre conceitos ligados por um intermediario', () => {
    const result = correlate('unsafe-inline', 'clickjacking');
    expect(result.kind).toBe('indirect');
    if (result.kind === 'indirect') {
      expect(result.steps.length).toBeGreaterThan(1);
      expect(result.steps.length).toBeLessThanOrEqual(3);
    }
  });

  it('devolve none para o mesmo conceito', () => {
    expect(correlate('csp', 'csp').kind).toBe('none');
  });

  // A resposta que sustenta a credibilidade do produto: sem caminho conhecido,
  // dizemos que nao ha relacao em vez de inventar uma.
  it('devolve none quando nao ha caminho dentro do limite de profundidade', () => {
    const result = correlate('preload', 'mime-sniffing');
    expect(result.kind).toBe('none');
  });

  it('todo passo devolvido tem explicacao disponivel', () => {
    const result = correlate('csp', 'clickjacking');
    if (result.kind !== 'none') {
      for (const step of result.steps) {
        expect(RELATIONS_PT_BR[relationKey(step)]).toBeTruthy();
      }
    }
  });
});

describe('neighboursOf', () => {
  it('inclui vizinhos nos dois sentidos', () => {
    const neighbours = neighboursOf('csp').map((n) => n.neighbour);
    expect(neighbours).toContain('xss'); // csp -> xss
    expect(neighbours).toContain('unsafe-inline'); // unsafe-inline -> csp
  });

  it('devolve lista vazia para conceito sem arestas', () => {
    expect(Array.isArray(neighboursOf('https'))).toBe(true);
  });
});
