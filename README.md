# OpenSec

**Check-up de segurança para o domínio da sua empresa.** Digite o endereço,
receba em segundos um relatório claro do que está certo, do que falta e de como
corrigir cada item.

Sem pentest. Sem exploração de vulnerabilidades. Só análise do que já é público.

```
OpenSec Score

  73/100   ████████░░░░   Razoável

  TLS            100  ★★★★★  ✔
  Certificado    100  ★★★★★  ✔
  Cabeçalhos      52  ★★★☆☆  ⚠
```

---

## Por que o OpenSec?

Já existem SecurityHeaders, Mozilla Observatory e SSL Labs. Eles dizem o quê. O
OpenSec explica **por quê** e **como resolver**.

Em vez de:

```
CSP    FAIL
```

Você recebe:

> ### Content Security Policy ausente
>
> Sua aplicação não informa ao navegador quais scripts podem ser executados.
>
> **Impacto** ★★★★☆
> Sem CSP, o navegador executa qualquer script que apareça na página — inclusive
> um injetado por um atacante. Isso aumenta significativamente o risco de ataques
> XSS, em que alguém rouba a sessão de login dos seus clientes ou captura o que
> eles digitam num formulário de pagamento.
>
> **Tempo estimado** 15 minutos
>
> **Como corrigir**
> ```http
> Content-Security-Policy: default-src 'self';
> ```

Três coisas saem disso:

- **Um relatório que um leigo entende.** O público-alvo é a PME que sabe que
  "segurança é importante" mas não tem analista nem orçamento para consultoria.
- **Um glossário que ensina.** Passe o mouse em qualquer termo técnico e veja o
  que ele significa — e, principalmente, **o que ele significa no seu site**
  ("no seu site, este cabeçalho está ausente"). Segure <kbd>Ctrl</kbd> e clique
  em dois termos para ver **como eles se correlacionam**.
- **Uma aba Aprender.** Cada conceito tem um artigo próprio, com as relações
  entre conceitos explicadas e materiais externos curados.

## Começar

Nenhuma configuração é necessária — não há banco de dados na v0.1.

```bash
npm install
npm run dev
```

Abra <http://localhost:3000> e digite um domínio.

### Docker

```bash
docker compose up --build
```

## Como funciona

```
Usuário digita o domínio
        │
        ▼
POST /api/scan  ──►  stream NDJSON (progresso ao vivo)
        │
        ▼
  Orquestrador ──► TLS · Certificado · Cabeçalhos   (analisadores independentes)
        │
        ▼
   Score ponderado ──► Recomendações priorizadas ──► Relatório explicado
```

O scan roda numa **única requisição** que devolve NDJSON em streaming: cada
analisador é emitido assim que termina. Isso dá o progresso ao vivo sem
precisar de fila de jobs nem estado compartilhado entre instâncias serverless.

### O princípio que sustenta a arquitetura

> **Analisadores nunca produzem texto para o usuário.** Eles emitem um
> `findingId` estável mais parâmetros tipados. Toda a prosa vive num catálogo
> por idioma.

Isso paga quatro vezes:

1. O bilinguismo vira troca de dados, não refatoração.
2. Testes de detecção não assertam strings.
3. O conteúdo de remediação — que é o valor do produto — é editável sem tocar em
   código de rede.
4. Um relatório salvo em português pode ser re-renderizado em inglês, porque o
   que persiste são IDs e parâmetros.

### Adicionar um analisador

```ts
export const meuAnalyzer: Analyzer<MeusDados> = {
  id: 'meu-modulo',
  category: 'dns',
  labelKey: 'analyzers.dns',
  phase: 1,
  budgetMs: 10_000,

  async run(ctx) {
    const probe = await ctx.http.homepage();   // já cacheada entre analisadores
    const registros = await ctx.dns.txt(ctx.domain);
    return { id: 'meu-modulo', category: 'dns', status: 'ok', score: 100,
             findings: [], data: {}, durationMs: 0 };
  },
};
```

Registre em `src/core/registry.ts` e dê um peso em
`src/knowledge/categories.ts`. Nada mais precisa mudar: o orquestrador, o
streaming e o scoring são agnósticos de quais analisadores existem.

Como `run()` recebe **um único argumento** e ele é inteiramente mockável, o
teste do analisador não abre socket nenhum — veja `tests/helpers/context.ts`.

## Score

Nota da categoria: `100 − Σ pesos dos achados`, com teto em 0.
Nota geral: média ponderada das categorias.

| Categoria | Peso |
|---|---|
| Cabeçalhos | 45 |
| TLS | 30 |
| Certificado | 25 |

**Renormalização** é o mecanismo central: uma categoria que não pôde ser medida
(WAF bloqueou, timeout) sai do numerador **e** do denominador, e aparece como
"não avaliada" com o motivo. Isso impede as duas distorções opostas — um site que
nos bloqueou não é tratado como inseguro, nem ganha pontos de graça.

| Faixa | Nota | Rótulo | Estrelas |
|---|---|---|---|
| 90–100 | A | Excelente | ★★★★★ |
| 80–89 | B | Bom | ★★★★☆ |
| 70–79 | C | Razoável | ★★★☆☆ |
| 55–69 | D | Fraco | ★★☆☆☆ |
| 0–54 | F | Crítico | ★☆☆☆☆ |

As recomendações são ordenadas por `severidade × peso ÷ esforço`, então
"adicione um cabeçalho" (5 minutos) fica acima de "reemita a cadeia de
certificados" (meia hora) com a mesma severidade. **Essa ordenação é o produto**:
quem não tem analista precisa saber o que fazer *primeiro*.

## Segurança

O servidor faz requisições para um hostname fornecido pelo usuário. As defesas
estão detalhadas em [ETHICS.md](./ETHICS.md); em resumo:

- Faixas privadas, loopback, link-local, CGNAT e metadados de nuvem bloqueadas.
- Endereços IPv4-mapeados desembrulhados antes da comparação.
- Validação no hook `lookup` do agente: o IP validado **é** o IP conectado, sem
  segunda resolução — fecha a janela de DNS rebinding em cada salto de redirect.
- Regra de ESLint impede importar `node:dns`/`node:tls`/`node:net`/`undici` ou
  usar `fetch` fora de `src/net/`, mantendo o ponto de saída único e auditável.

> **Ressalva honesta:** o rate limit padrão é em memória e **não funciona entre
> instâncias serverless** — cada instância tem o próprio contador. Para produção
> a sério, ele precisa de um backend compartilhado atrás da mesma interface.

## Comandos

```bash
npm run dev         # servidor de desenvolvimento
npm run build       # build de produção
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # testes unitários e de componente
npm run test:e2e    # testes que tocam a rede (fora do CI)
```

## Stack

Next.js 16 (App Router) · React 19 · TypeScript 5.9 estrito · Tailwind 4 ·
next-intl · Zod 4 · Vitest 4 · undici

Rotas de scan rodam em **runtime Node**, nunca Edge: `node:tls` e `node:dns` não
existem no Edge.

## Roadmap

v0.1 entrega HTTPS, TLS, cabeçalhos, score, explicações e glossário.
DNS/SPF/DMARC vêm na v0.2; cookies e exposição pública na v0.3; histórico e
usuários na v1.0. Ver [ROADMAP.md](./ROADMAP.md).

## Licença

MIT
