# OpenSec — Roadmap

O OpenSec é construído em camadas finas: cada versão entrega uma fatia vertical
que funciona de ponta a ponta, em vez de meio produto em todas as frentes.

Legenda: ✅ pronto · 🚧 em andamento · ⬜ planejado

---

## v0.1 — Fundação `✅`

A fatia vertical completa: domínio → API → análise → relatório explicado.

| | Item | Descrição |
|---|---|---|
| ✅ | **HTTPS / TLS** | Sondagem das versões TLS 1.0–1.3, cifras e forward secrecy |
| ✅ | **Certificado** | Validade, cadeia, SANs, algoritmo de assinatura, tamanho de chave |
| ✅ | **Headers** | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP, COEP |
| ✅ | **Redirect HTTP→HTTPS** | Detecção sem seguir o redirecionamento |
| ✅ | **Score** | Nota 0–100 ponderada, com renormalização de categorias não medidas |
| ✅ | **Recomendações** | Priorizadas por severidade × peso ÷ esforço |
| ✅ | **Camada de explicação** | Impacto em linguagem simples, estrelas, tempo estimado, snippet copiável |
| ✅ | **Glossário interativo** | Tooltip contextual + correlação entre termos via grafo de conceitos |
| ✅ | **Aprender** | Artigo por conceito, com relações explicadas e materiais externos |
| ✅ | **Bilíngue** | pt-BR e en em toda a interface, findings, glossário e correlações |
| ✅ | **Defesa contra SSRF** | Validação de IP no hook de conexão, sem janela TOCTOU |

## v0.2 — DNS e e-mail `⬜`

| | Item | Notas de implementação já levantadas |
|---|---|---|
| ⬜ | **DNS** | A, AAAA, MX, NS, CNAME, CAA, TXT. `ENODATA` e `ENOTFOUND` não podem ser colapsados: "sem registro MX" e "domínio inexistente" geram relatórios diferentes |
| ⬜ | **SPF** | Dois registros `v=spf1` é falha dura (a RFC 7208 obriga PermError). Percorrer o **limite de 10 lookups** — acima disso o registro inteiro falha silenciosamente, e poucas ferramentas checam |
| ⬜ | **DMARC** | `p=none` vs `quarantine` vs `reject`, `pct`, `rua`. Ausência é achado crítico |
| ⬜ | **DKIM** | Seletores **não podem ser enumerados**. Sondar ~30 comuns e, quando nenhum casar, reportar "desconhecido" com desconto zero — nunca "ausente" |

> Domínio sem MX **não** torna a categoria não aplicável: um domínio sem e-mail
> ainda precisa de `-all` e `p=reject`, ou será falsificado.

## v0.3 — Cookies, tecnologias e exposição `⬜`

| | Item | Notas |
|---|---|---|
| ⬜ | **Cookies** | Flags `Secure`, `HttpOnly`, `SameSite`. Usar `getSetCookie()` — nunca `get('set-cookie')`, porque `Expires=Wed, 09 Jun 2027` contém vírgula e o split é irrecuperável |
| ⬜ | **Detecção de tecnologias** | Tabela declarativa de assinaturas (header, cookie, HTML, meta, script), não cadeia de `if` |
| ⬜ | **Exposição pública** | robots.txt, sitemap.xml, security.txt, `.git/HEAD`, `.env`, backups. Exige baseline de soft-404 para não dar falso positivo em SPA com catch-all |

> Para `.git`, buscar **apenas** `/.git/HEAD` e parar. Buscar `config` ou objetos
> seria extração de repositório, não detecção — do lado errado da linha ética.

## v0.4 — Apresentação `⬜`

| | Item |
|---|---|
| ⬜ | **Exportar PDF** (estilo de impressão já existe; falta o botão e o cabeçalho de relatório) |
| ⬜ | **Dashboard** com visão consolidada por domínio |
| ⬜ | **Imagem OG dinâmica** com a nota, para o link desdobrar no WhatsApp e Slack |
| ⬜ | **Aprender** expandido: trilhas por nível e busca |

## v1.0 — Plataforma `⬜`

| | Item |
|---|---|
| ⬜ | **Banco de dados** (PostgreSQL + Prisma). A interface `ScanStore` já existe com `listByDomain` sem chamador — é a costura pronta |
| ⬜ | **Histórico** por domínio e comparação entre duas datas |
| ⬜ | **Usuários e organizações** |
| ⬜ | **API pública** para integração |
| ⬜ | **Monitoramento diário** com alerta de certificado prestes a expirar |
| ⬜ | **Verificação de vazamentos** via catálogo público do HIBP |

> Ao guardar histórico, persistir também a `engineVersion`. Sem ela, a
> comparação entre datas mostra regressões fantasma sempre que um peso do
> scoring for reajustado.

---

## Fora de escopo, permanentemente

Estes itens não entram em nenhuma versão. Eles definem o que o OpenSec é.

- Exploração de vulnerabilidades
- Varredura de portas, força bruta, enumeração de diretórios
- Envio de formulários ou tentativa de autenticação
- Qualquer requisição construída para provocar erro ou contornar controles

Ver [ETHICS.md](./ETHICS.md).
