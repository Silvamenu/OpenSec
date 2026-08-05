import type { Category } from '@/core/types';

/**
 * Pesos por categoria.
 *
 * Categorias com peso 0 sao informativas e nunca pontuam. As que ainda nao
 * existem na v0.1 (dns, email, cookies, exposure, tech) ficam declaradas com o
 * peso que terao — como a media e renormalizada sobre as categorias realmente
 * medidas (ver scoring/score.ts), acrescenta-las nas v0.2/v0.3 nao exige
 * reescrever nada nem recalibrar o que ja existe.
 */
export const CATEGORY_WEIGHTS: Record<Category, number> = {
  tls: 30,
  certificate: 25,
  headers: 45,

  // Entram nas proximas versoes, conforme o ROADMAP.
  dns: 0,
  email: 0,
  cookies: 0,
  exposure: 0,

  // Sempre informativas.
  general: 0,
  tech: 0,
  leaks: 0,
};

/** Ordem de exibicao dos cards no relatorio. */
export const CATEGORY_ORDER: Category[] = [
  'tls',
  'certificate',
  'headers',
  'dns',
  'email',
  'cookies',
  'exposure',
  'tech',
  'leaks',
  'general',
];
