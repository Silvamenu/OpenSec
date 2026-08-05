# Ética e limites do OpenSec

Este documento é a especificação do comportamento do scanner, não uma declaração
de intenções. Ele enumera **toda** requisição que o OpenSec pode emitir, e os
limites estão implementados em código — não apenas prometidos aqui.

## O princípio

> O OpenSec coleta e analisa apenas informação que **já é pública** ou que o
> **próprio servidor entrega voluntariamente** a qualquer visitante.

Não há exploração, ataque ou pentest. Uma análise completa faz menos requisições
do que um único carregamento de página num navegador comum.

## O que o scanner faz

Na v0.1, uma análise emite exatamente estas requisições:

| Requisição | Propósito | Equivalente no navegador |
|---|---|---|
| 4 handshakes TLS (um por versão do protocolo) | Descobrir quais versões o servidor aceita | Abrir o site quatro vezes |
| 1 handshake TLS adicional | Ler o certificado apresentado publicamente | Clicar no cadeado |
| 1 `GET https://dominio/` | Ler os cabeçalhos de resposta | Abrir a página inicial |
| 1 `GET http://dominio/` (sem seguir redirect) | Verificar se existe redirecionamento para HTTPS | Digitar o endereço sem `https://` |
| 1 consulta DNS tipo A | Resolver o IP do alvo | Qualquer acesso ao site |

Nada é enviado após o handshake TLS além da requisição HTTP acima. O corpo da
resposta é lido com teto de 512 KB e **não é armazenado**.

## O que o scanner não faz

- **Não explora vulnerabilidades.** Nenhuma requisição é construída para
  provocar erro, injetar dados ou contornar controles.
- **Não faz varredura de portas.** Apenas 80 e 443, apenas no host informado.
- **Não faz força bruta nem enumeração de diretórios.**
- **Não envia formulários** e não tenta autenticação.
- **Não cria, altera ou apaga** nada no site analisado.
- **Não armazena o conteúdo** das páginas analisadas.

## Limites implementados em código

Estes valores são configuráveis por variável de ambiente, e os padrões estão em
[`src/core/config.ts`](./src/core/config.ts):

| Controle | Padrão | Onde é imposto |
|---|---|---|
| Requisições por análise | 40 | `SafeHttpClient` lança ao exceder |
| Consultas DNS por análise | 80 | `CachingResolver` lança ao exceder |
| Tempo total | 25 s | `Deadline` aborta as pendentes |
| Timeout por requisição | 8 s | `AbortSignal.timeout` |
| Redirecionamentos seguidos | 5 | `SafeHttpClient` |
| Leitura por resposta | 512 KB | Contagem de bytes no stream, sem confiar no `content-length` |
| Análises por IP | 5 a cada 10 min | `InMemoryRateLimiter` |
| Análises por domínio | 1 a cada 60 s | Impede usar o OpenSec para martelar terceiros |

O `User-Agent` é fixo e identificável, com URL de contato:

```
OpenSec/0.1 (+https://github.com/Silvamenu/OpenSec; scanner passivo de configuracao publica)
```

## Proteção de quem opera o OpenSec

O servidor faz requisições para um hostname fornecido pelo usuário, o que seria
uma porta de entrada para SSRF. As defesas:

- Endereços privados, de loopback, link-local, CGNAT e de metadados de nuvem
  (`169.254.169.254`, `fd00:ec2::254`) são bloqueados.
- Endereços IPv4-mapeados (`::ffff:127.0.0.1`) são desembrulhados **antes** da
  comparação — sem isso o bloqueio seria contornável.
- A validação acontece no hook `lookup` do agente de conexão, então o endereço
  validado **é** o endereço conectado. Não há segunda resolução, o que fecha a
  janela de DNS rebinding, inclusive em cada salto de redirecionamento.
- IPs literais, `localhost` e sufixos internos (`.local`, `.internal`,
  `.home.arpa`) são recusados antes de qualquer consulta DNS.
- Nomes IDN são convertidos para punycode antes da validação, para que
  homóglifos não passem por lógica baseada em string.

Regra de ESLint impede que qualquer arquivo fora de `src/net/` importe
`node:dns`, `node:tls`, `node:net`, `undici` ou use `fetch` global. Isso mantém
o ponto de saída único e auditável.

## O que uma nota alta significa — e o que não significa

A nota do OpenSec é **um retrato da configuração pública do domínio**, não uma
avaliação completa de segurança.

Um site com nota 100 pode ter SQL injection, senhas fracas, permissões erradas no
banco ou dados vazando por uma API interna. Nada disso é visível de fora sem
testes invasivos — que o OpenSec deliberadamente não faz.

Essa frase aparece no rodapé de todo relatório. É a diferença entre uma
ferramenta em que um profissional de segurança confia e uma que ele descarta.

## Limitações que reportamos honestamente

Quando não sabemos, dizemos que não sabemos. Nunca preenchemos a lacuna com um
palpite:

- **CDN na frente do servidor** — TLS, cabeçalhos e localização passam a
  descrever a borda da CDN, não o servidor da empresa. O relatório avisa.
- **Bloqueio por WAF** — a categoria vira "não avaliada" e sai da nota, em vez de
  ser penalizada. Um site que nos bloqueia não é um site inseguro.
- **Versões TLS não testáveis** — quando a biblioteca criptográfica do nosso
  servidor recusa uma versão legada, reportamos "não foi possível testar", não
  "não suportado". São coisas diferentes.
- **Correlação entre conceitos** — quando não há relação conhecida entre dois
  termos do glossário, dizemos isso, em vez de inventar uma explicação plausível.

## Uso responsável

O OpenSec foi feito para você analisar **domínios que você controla** ou para os
quais tem autorização. Embora todas as verificações usem apenas informação
pública, verificar sistemas de terceiros pode ter implicações contratuais ou
legais dependendo da jurisdição.

Encontrou um problema de segurança no próprio OpenSec? Ver
[SECURITY.md](./SECURITY.md).
