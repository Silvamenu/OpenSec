import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // `standalone` emite um bundle autocontido, necessario para a imagem Docker
  // (self-hosting). Na Vercel ele PRECISA ficar desligado: o pipeline dela faz o
  // proprio tracing e procura .next/next-server.js.nft.json, que o modo
  // standalone nao produz onde ela espera — o build falha com ENOENT.
  // A Vercel define VERCEL=1 durante o build.
  ...(process.env['VERCEL'] ? {} : { output: 'standalone' as const }),
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['undici'],
};

export default withNextIntl(nextConfig);
