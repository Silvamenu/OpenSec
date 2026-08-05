import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // A API fica FORA do segmento de locale: /api/scan e agnostica de idioma,
  // porque devolve IDs de finding, nunca texto.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
