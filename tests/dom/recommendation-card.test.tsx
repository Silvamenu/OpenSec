import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import messages from '../../messages/pt-BR.json';
import { RecommendationCard } from '@/components/report/RecommendationCard';
import { getFindingContent } from '@/knowledge';
import { FINDING_IDS, FINDING_META } from '@/knowledge/meta';
import type { Finding } from '@/core/types';

/**
 * Regressao de uma classe de bug real: a copia do catalogo carrega marcacao
 * [[conceito|texto]], e qualquer campo renderizado sem passar pelo <RichText>
 * vaza essa marcacao crua para a tela. Aconteceu com o campo `what`, que ficou
 * de fora quando so `impact` e `howToFix` foram ligados ao RichText.
 *
 * O teste percorre TODO o catalogo, entao um campo novo com marcacao que
 * alguem esqueca de ligar ao RichText cai aqui.
 */

const PARAMS = {
  days: 12,
  cipher: 'ECDHE-RSA-AES128-SHA',
  versions: 'TLSv1',
  value: 'nginx/1.18.0',
  domain: 'exemplo.com.br',
  algorithm: 'SHA-1',
  bits: 1024,
  maxAge: 300,
  source: '*',
  status: 403,
  provider: 'Cloudflare',
  chainLength: 2,
};

function renderFinding(id: (typeof FINDING_IDS)[number]) {
  const meta = FINDING_META[id];
  const finding: Finding = {
    id,
    severity: meta.defaultSeverity,
    weight: meta.defaultWeight,
    params: PARAMS,
  };

  return render(
    <NextIntlClientProvider locale="pt-BR" messages={messages}>
      <RecommendationCard
        finding={finding}
        content={getFindingContent(id, 'pt-BR')}
        index={0}
      />
    </NextIntlClientProvider>,
  );
}

describe('RecommendationCard', () => {
  it.each(FINDING_IDS)('nao vaza marcacao de glossario nem placeholder em %s', (id) => {
    const { container, unmount } = renderFinding(id);
    const text = container.textContent ?? '';

    expect(text, `${id}: marcacao [[...]] chegou crua na tela`).not.toMatch(/\[\[/);
    expect(text, `${id}: marcacao ]] chegou crua na tela`).not.toMatch(/\]\]/);
    expect(text, `${id}: placeholder {{...}} nao interpolado`).not.toMatch(/\{\{/);

    unmount();
  });

  it('mostra titulo, impacto em estrelas e tempo estimado', () => {
    renderFinding('headers.csp.missing');

    expect(screen.getByText('Content Security Policy ausente')).toBeTruthy();
    // impactStars = 4 -> quatro estrelas cheias
    expect(screen.getByLabelText('4/5')).toBeTruthy();
    expect(screen.getByText(/15 minutos/)).toBeTruthy();
  });

  it('renderiza o snippet de correcao quando existe', () => {
    const { container } = renderFinding('headers.csp.missing');
    const code = container.querySelector('pre code');

    expect(code?.textContent).toContain("Content-Security-Policy: default-src 'self';");
  });
});
