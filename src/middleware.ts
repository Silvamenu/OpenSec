import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // A API fica FORA do segmento de locale: /api/scan e agnostica de idioma,
  // porque devolve IDs de finding, nunca texto.
  //
  // ATENCAO ao padrao usado aqui. O matcher idiomatico do next-intl termina com
  // `.*\..*`, que pula qualquer caminho contendo ponto — a intencao e nao
  // processar arquivos estaticos. Mas a rota principal deste app e
  // /scan/<dominio>, e dominio SEMPRE tem ponto: com aquele padrao,
  // /scan/empresa.com.br nunca chegava ao middleware, o locale nunca era
  // resolvido e a pagina caia em 404. So a forma com prefixo funcionava, por
  // acidente.
  //
  // Por isso excluimos extensoes conhecidas em vez de "qualquer ponto".
  matcher: [
    '/((?!api|_next|_vercel|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|woff|woff2|ttf|txt|xml|webmanifest)$).*)',
  ],
};
