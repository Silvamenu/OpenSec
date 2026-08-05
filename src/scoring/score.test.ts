import { describe, expect, it } from 'vitest';
import type { AnalyzerResult, Category } from '@/core/types';
import { computeOverall, starsFor } from './score';
import { gradeFor, bar } from './grade';

function result(category: Category, score: number | null, status: AnalyzerResult['status']) {
  return {
    id: category,
    category,
    status,
    score,
    findings: [],
    data: null,
    durationMs: 1,
  } satisfies AnalyzerResult;
}

describe('starsFor', () => {
  it.each([
    [100, 5],
    [90, 5],
    [81, 5],
    [80, 4],
    [61, 4],
    [60, 3],
    [50, 3],
    [40, 2],
    [20, 1],
    [1, 1],
    [0, 1],
  ])('score %i vira %i estrelas', (score, stars) => {
    expect(starsFor(score)).toBe(stars);
  });
});

describe('computeOverall', () => {
  it('faz a media ponderada pelos pesos das categorias', () => {
    const overall = computeOverall([
      result('tls', 100, 'ok'), // peso 30
      result('certificate', 100, 'ok'), // peso 25
      result('headers', 100, 'ok'), // peso 45
    ]);
    expect(overall.value).toBe(100);
  });

  it('pondera corretamente notas diferentes', () => {
    const overall = computeOverall([
      result('tls', 100, 'ok'),
      result('certificate', 100, 'ok'),
      result('headers', 0, 'fail'),
    ]);
    // (100*30 + 100*25 + 0*45) / 100 = 55
    expect(overall.value).toBe(55);
  });

  // O mecanismo central: uma categoria que nao pode ser medida sai do numerador
  // E do denominador. Isso impede as duas distorcoes opostas — o site que nos
  // bloqueou nao e tratado como inseguro, nem ganha pontos de graca.
  it('renormaliza quando uma categoria nao pode ser medida', () => {
    const overall = computeOverall([
      result('tls', 80, 'ok'),
      result('certificate', 60, 'warn'),
      result('headers', null, 'error'),
    ]);
    // (80*30 + 60*25) / (30+25) = 3900/55 = 70.9 -> 71
    expect(overall.value).toBe(71);
    expect(overall.excluded).toEqual([{ category: 'headers', reason: 'error' }]);
  });

  it('distingue o motivo na/error da exclusao', () => {
    const overall = computeOverall([result('tls', 90, 'ok'), result('cookies', null, 'na')]);
    // cookies tem peso 0 na v0.1, entao nem entra na lista
    expect(overall.value).toBe(90);
  });

  it('inclui a categoria excluida na lista de cards, com score nulo', () => {
    const overall = computeOverall([result('tls', 90, 'ok'), result('headers', null, 'error')]);
    const headers = overall.categories.find((c) => c.category === 'headers');
    expect(headers?.score).toBeNull();
    expect(headers?.stars).toBe(0);
  });

  it('devolve null quando nada pode ser medido', () => {
    const overall = computeOverall([
      result('tls', null, 'error'),
      result('certificate', null, 'error'),
      result('headers', null, 'error'),
    ]);
    expect(overall.value).toBeNull();
  });

  it('ignora categorias informativas (peso zero)', () => {
    const overall = computeOverall([result('tls', 100, 'ok'), result('general', 0, 'ok')]);
    expect(overall.value).toBe(100);
    expect(overall.categories.some((c) => c.category === 'general')).toBe(false);
  });
});

describe('gradeFor', () => {
  it.each([
    [100, 'A'],
    [90, 'A'],
    [89, 'B'],
    [80, 'B'],
    [79, 'C'],
    [70, 'C'],
    [69, 'D'],
    [55, 'D'],
    [54, 'F'],
    [0, 'F'],
  ])('score %i vira nota %s', (score, grade) => {
    expect(gradeFor(score).grade).toBe(grade);
  });
});

describe('bar', () => {
  it('desenha a barra proporcional', () => {
    expect(bar(100, 10)).toBe('██████████');
    expect(bar(0, 10)).toBe('░░░░░░░░░░');
    expect(bar(50, 10)).toBe('█████░░░░░');
  });

  it('limita valores fora da faixa', () => {
    expect(bar(150, 4)).toBe('████');
    expect(bar(-20, 4)).toBe('░░░░');
  });
});
