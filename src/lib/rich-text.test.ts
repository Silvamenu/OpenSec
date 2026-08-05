import { describe, expect, it } from 'vitest';
import { parseRichText, stripRichText } from './rich-text';

describe('parseRichText', () => {
  it('devolve texto puro quando nao ha marcacao', () => {
    expect(parseRichText('texto simples')).toEqual([{ kind: 'text', value: 'texto simples' }]);
  });

  it('reconhece marcacao com rotulo', () => {
    const nodes = parseRichText('risco de [[xss|ataques XSS]] no site');
    expect(nodes).toEqual([
      { kind: 'text', value: 'risco de ' },
      { kind: 'term', concept: 'xss', label: 'ataques XSS' },
      { kind: 'text', value: ' no site' },
    ]);
  });

  it('usa o id como rotulo quando nao ha rotulo explicito', () => {
    const nodes = parseRichText('sobre [[csp]] aqui');
    expect(nodes[1]).toEqual({ kind: 'term', concept: 'csp', label: 'csp' });
  });

  it('reconhece varias marcacoes na mesma frase', () => {
    const nodes = parseRichText('[[csp|CSP]] mitiga [[xss|XSS]]');
    expect(nodes.filter((n) => n.kind === 'term')).toHaveLength(2);
  });

  // Degradar para texto e melhor que sumir da pagina: um id errado no catalogo
  // nao deve apagar a frase do relatorio.
  it('degrada para texto quando o conceito nao existe', () => {
    const nodes = parseRichText('sobre [[inexistente|alguma coisa]] aqui');
    expect(nodes).toEqual([
      { kind: 'text', value: 'sobre ' },
      { kind: 'text', value: 'alguma coisa' },
      { kind: 'text', value: ' aqui' },
    ]);
  });

  it('e reentrante: chamadas repetidas dao o mesmo resultado', () => {
    const input = '[[csp|CSP]] e [[hsts|HSTS]]';
    expect(parseRichText(input)).toEqual(parseRichText(input));
  });

  it('lida com string vazia', () => {
    expect(parseRichText('')).toEqual([]);
  });
});

describe('stripRichText', () => {
  it('remove a marcacao mantendo o rotulo', () => {
    expect(stripRichText('risco de [[xss|ataques XSS]] real')).toBe('risco de ataques XSS real');
  });

  it('usa o id quando nao ha rotulo', () => {
    expect(stripRichText('sobre [[csp]]')).toBe('sobre csp');
  });
});
