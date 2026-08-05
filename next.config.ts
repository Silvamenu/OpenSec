import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // `standalone` emite um bundle autocontido. E uma necessidade de EMPACOTAMENTO
  // (a imagem Docker copia .next/standalone), nao do build padrao — e ligá-lo
  // por padrao quebra os dois outros caminhos:
  //
  //   - na Vercel, o build falha com ENOENT .next/next-server.js.nft.json,
  //     porque a plataforma faz o proprio tracing e procura esse arquivo;
  //   - localmente, `next start` recusa servir e os assets estaticos vao a 404,
  //     deixando "npm run build && npm start" quebrado.
  //
  // Por isso e opt-in: só o Dockerfile define OPENSEC_STANDALONE=1.
  ...(process.env['OPENSEC_STANDALONE'] ? { output: 'standalone' as const } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['undici'],
};

export default withNextIntl(nextConfig);
