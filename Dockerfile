# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Opt-in do bundle autocontido: e o unico lugar que precisa dele. Ver o
# comentario em next.config.ts para o porque de nao ser o padrao.
ENV OPENSEC_STANDALONE=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001

# `output: 'standalone'` no next.config.ts emite um bundle autocontido.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

# NOTA: o Alpine linka contra OpenSSL 3.x, com o mesmo comportamento de
# security level que exige `ciphers: 'DEFAULT@SECLEVEL=0'` nas sondas de TLS
# 1.0/1.1 (ver src/net/tls-probe.ts). A deteccao de protocolo legado precisa de
# smoke test NESTA imagem, nao so na maquina de desenvolvimento.
CMD ["node", "server.js"]
