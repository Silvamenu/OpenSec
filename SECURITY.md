# Política de segurança

## Reportar uma vulnerabilidade

Encontrou um problema de segurança **no próprio OpenSec**? Abra um
[security advisory privado](https://github.com/Silvamenu/OpenSec/security/advisories/new)
no GitHub, em vez de uma issue pública.

Áreas de maior interesse, por ordem de impacto:

1. **Contorno da defesa contra SSRF** (`src/net/guard.ts`, `src/net/http-client.ts`)
   — qualquer entrada que faça o servidor conectar a um endereço privado, de
   loopback ou de metadados de nuvem.
2. **Contorno da validação de domínio** (`src/lib/domain.ts`) — entrada que
   passe pela normalização e chegue à camada de rede como algo inesperado.
3. **Esgotamento de recursos** — entrada que faça um scan exceder os limites de
   requisições, consultas DNS, tempo ou memória documentados em
   [ETHICS.md](./ETHICS.md).
4. **Falso negativo em achado crítico** — uma configuração genuinamente insegura
   que o OpenSec reporta como correta. Isso não é um bug qualquer: o produto
   existe para ser confiável.

## Escopo

O OpenSec analisa domínios de terceiros a pedido do usuário. Se você é
responsável por um domínio e quer que ele seja recusado pelo serviço público,
abra uma issue.

## Testes de segurança contra o próprio OpenSec

Testar a instância pública é aceitável dentro de limites razoáveis: sem
degradação de serviço, sem automação de alto volume, sem tentar acessar dados de
outros usuários. Prefira rodar localmente com `npm run dev`.
