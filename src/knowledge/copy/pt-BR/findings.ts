import type { FindingId } from '@/knowledge/meta';
import type { FindingCopy } from '@/knowledge/types';

/**
 * Copia dos findings em portugues.
 *
 * `satisfies Record<FindingId, FindingCopy>` e a peca que faz isto funcionar na
 * pratica: uma traducao faltando vira ERRO DE COMPILACAO, e um finding sem texto
 * de remediacao nao consegue ser lancado.
 *
 * Marcacao [[conceito|texto exibido]] liga o termo ao glossario. Autolink por
 * varredura de sinonimos foi descartado: casaria dentro de snippets de codigo e
 * de nomes de cabecalho, gerando ruido.
 */
export const FINDINGS_PT_BR = {
  /* ---------------------------------------------------------------- TLS -- */
  'tls.legacy.tls10': {
    title: 'Seu site aceita TLS 1.0',
    what: 'O servidor ainda aceita conexoes usando [[tls-1-0|TLS 1.0]], um protocolo de 1999.',
    impact:
      'O TLS 1.0 tem falhas conhecidas e sem correcao possivel. Alguem na mesma rede que seu ' +
      'cliente — num Wi-Fi publico, por exemplo — pode forcar a conexao a usar essa versao ' +
      'antiga e entao ler ou alterar o que trafega, um ataque chamado [[mitm|man-in-the-middle]]. ' +
      'Alem disso, o TLS 1.0 e proibido pelo PCI-DSS, entao aceitar cartao com ele ativo pode ' +
      'colocar sua empresa fora de conformidade.',
    howToFix:
      'Desative TLS 1.0 e 1.1 na configuracao do servidor, deixando apenas TLS 1.2 e 1.3. ' +
      'Se voce usa uma CDN como a Cloudflare, essa configuracao fica no painel dela, nao no seu servidor.',
    docs: [
      {
        label: 'Mozilla — Configuracao TLS recomendada',
        url: 'https://wiki.mozilla.org/Security/Server_Side_TLS',
      },
      { label: 'RFC 8996 — Descontinuacao de TLS 1.0 e 1.1', url: 'https://www.rfc-editor.org/rfc/rfc8996' },
    ],
  },
  'tls.legacy.tls11': {
    title: 'Seu site aceita TLS 1.1',
    what: 'O servidor ainda aceita conexoes usando TLS 1.1.',
    impact:
      'O TLS 1.1 foi oficialmente descontinuado em 2021 e nao recebe mais correcoes. ' +
      'Navegadores modernos ja o recusam, entao mante-lo ativo nao ajuda nenhum visitante ' +
      'legitimo — apenas amplia a superficie de ataque.',
    howToFix: 'Deixe apenas TLS 1.2 e TLS 1.3 habilitados no servidor ou no painel da sua CDN.',
    docs: [
      {
        label: 'Mozilla — Configuracao TLS recomendada',
        url: 'https://wiki.mozilla.org/Security/Server_Side_TLS',
      },
    ],
  },
  'tls.modern.no-tls12': {
    title: 'Seu site nao suporta TLS 1.2 nem 1.3',
    what: 'Nao conseguimos estabelecer conexao usando nenhuma versao moderna do protocolo.',
    impact:
      'Sem [[tls-1-2|TLS 1.2]] ou superior, navegadores atuais recusam abrir o site. ' +
      'Na pratica, parte dos seus visitantes ve uma tela de erro em vez da sua pagina.',
    howToFix:
      'Ative TLS 1.2 e TLS 1.3 no servidor. Em servidores antigos isso costuma exigir ' +
      'atualizar a biblioteca OpenSSL junto.',
    docs: [
      {
        label: 'Mozilla SSL Configuration Generator',
        url: 'https://ssl-config.mozilla.org/',
      },
    ],
  },
  'tls.modern.no-tls13': {
    title: 'TLS 1.3 nao esta habilitado',
    what: 'O servidor aceita TLS 1.2, mas nao oferece [[tls-1-3|TLS 1.3]].',
    impact:
      'Nao e uma falha de seguranca: o TLS 1.2 bem configurado continua seguro. Mas o TLS 1.3 ' +
      'e mais rapido (menos idas e voltas para abrir a conexao) e elimina por design varias ' +
      'configuracoes inseguras que ainda sao possiveis no 1.2.',
    howToFix: 'Habilite TLS 1.3 no servidor. Em geral e adicionar uma palavra na linha de configuracao.',
    docs: [{ label: 'Cloudflare — O que e TLS 1.3', url: 'https://www.cloudflare.com/learning/ssl/what-is-tls-1-3/' }],
  },
  'tls.forward-secrecy.missing': {
    title: 'Conexoes sem forward secrecy',
    what: 'A cifra negociada ({{cipher}}) nao oferece [[forward-secrecy|forward secrecy]].',
    impact:
      'Sem forward secrecy, quem gravar o trafego criptografado hoje consegue le-lo depois, ' +
      'caso um dia obtenha a chave privada do servidor. Com forward secrecy, cada conexao usa ' +
      'uma chave temporaria e o trafego passado continua protegido mesmo se a chave vazar.',
    howToFix: 'Priorize cifras ECDHE ou DHE na configuracao do servidor.',
    docs: [
      {
        label: 'Mozilla — Configuracao TLS recomendada',
        url: 'https://wiki.mozilla.org/Security/Server_Side_TLS',
      },
    ],
  },
  'tls.version.untested': {
    title: 'Algumas versoes de TLS nao puderam ser testadas',
    what:
      'Nao foi possivel testar {{versions}} porque a biblioteca criptografica deste servidor ' +
      'de analise se recusa a usar essas versoes.',
    impact:
      'Isto NAO significa que seu site esteja seguro nem inseguro quanto a essas versoes — ' +
      'significa que nao chegamos a perguntar ao seu servidor. Preferimos dizer isso a dar uma ' +
      'resposta que nao medimos.',
    howToFix:
      'Se voce precisa dessa confirmacao, ferramentas especializadas como o SSL Labs testam ' +
      'protocolos legados com um cliente preparado para isso.',
    docs: [{ label: 'Qualys SSL Labs', url: 'https://www.ssllabs.com/ssltest/' }],
  },

  /* -------------------------------------------------------- Certificado -- */
  'certificate.expired': {
    title: 'Certificado expirado',
    what: 'O [[certificate|certificado]] venceu ha {{days}} dia(s).',
    impact:
      'Todos os navegadores exibem uma tela vermelha de aviso antes de deixar o visitante ' +
      'entrar. Na pratica, seu site esta fora do ar para a maioria das pessoas, e quem insistir ' +
      'em entrar aprende a ignorar avisos de seguranca.',
    howToFix:
      'Renove o certificado imediatamente. Se usa Let\'s Encrypt, verifique por que a renovacao ' +
      'automatica falhou — normalmente e o certbot parado ou uma regra de firewall.',
    docs: [{ label: "Let's Encrypt — Documentacao", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.expiring-critical': {
    title: 'Certificado expira em menos de 15 dias',
    what: 'O certificado vence em {{days}} dia(s).',
    impact:
      'Quando vencer, o site passa a exibir aviso de seguranca para todos os visitantes. ' +
      'Esse costuma ser um incidente de madrugada e fim de semana.',
    howToFix: 'Renove agora e confirme que a renovacao automatica esta funcionando.',
    docs: [{ label: "Let's Encrypt — Documentacao", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.expiring-soon': {
    title: 'Certificado expira em menos de 30 dias',
    what: 'O certificado vence em {{days}} dia(s).',
    impact: 'Ainda ha tempo, mas convem confirmar que a renovacao automatica esta ativa.',
    howToFix: 'Verifique o agendamento de renovacao (certbot, acme.sh ou o painel da sua hospedagem).',
    docs: [{ label: "Let's Encrypt — Documentacao", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.self-signed': {
    title: 'Certificado autoassinado',
    what: 'O certificado nao foi emitido por uma [[ca|autoridade certificadora]] reconhecida.',
    impact:
      'Um [[self-signed|certificado autoassinado]] criptografa a conexao, mas nao prova que o ' +
      'servidor e realmente o seu. Como o navegador nao consegue verificar quem emitiu, ele ' +
      'exibe um aviso grave — e um atacante poderia apresentar o proprio certificado sem que ' +
      'ninguem percebesse.',
    howToFix:
      'Emita um certificado gratuito com Let\'s Encrypt. Leva poucos minutos e e reconhecido ' +
      'por todos os navegadores.',
    docs: [{ label: "Let's Encrypt", url: 'https://letsencrypt.org/pt-br/getting-started/' }],
  },
  'certificate.chain-incomplete': {
    title: 'Cadeia de certificados incompleta',
    what: 'O servidor nao envia todos os certificados intermediarios da [[certificate-chain|cadeia]].',
    impact:
      'Navegadores de desktop costumam contornar isso sozinhos, entao o problema passa ' +
      'despercebido. Mas muitos aplicativos de celular, clientes de e-mail e integracoes de API ' +
      'falham na conexao. E o tipo de erro que aparece como "funciona no meu computador, mas o ' +
      'app do cliente nao conecta".',
    howToFix:
      'Configure o servidor para enviar o arquivo de cadeia completo (normalmente fullchain.pem, ' +
      'nao cert.pem).',
    docs: [{ label: 'SSL Labs — Teste de cadeia', url: 'https://www.ssllabs.com/ssltest/' }],
  },
  'certificate.hostname-mismatch': {
    title: 'O certificado nao cobre este dominio',
    what: 'O dominio {{domain}} nao aparece na lista de nomes do certificado ([[san|SAN]]).',
    impact:
      'O navegador rejeita a conexao com aviso de seguranca, porque o certificado apresentado ' +
      'foi emitido para outro endereco. Do ponto de vista do navegador, isso e indistinguivel ' +
      'de um ataque.',
    howToFix:
      'Emita um certificado que inclua este dominio na lista de nomes alternativos, ou ajuste o ' +
      'servidor para apresentar o certificado correto neste host.',
    docs: [
      {
        label: 'MDN — Subject Alternative Name',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_Guides/TLS',
      },
    ],
  },
  'certificate.weak-signature': {
    title: 'Certificado assinado com algoritmo fraco',
    what: 'A assinatura usa {{algorithm}}.',
    impact:
      'O [[sha1|SHA-1]] foi quebrado na pratica em 2017: e viavel produzir dois documentos ' +
      'diferentes com a mesma assinatura. Isso abre caminho para falsificar um certificado que ' +
      'o navegador aceitaria como seu.',
    howToFix: 'Reemita o certificado pedindo assinatura SHA-256. Qualquer CA atual ja faz isso por padrao.',
    docs: [{ label: 'Mozilla — Politica de certificados', url: 'https://wiki.mozilla.org/CA' }],
  },
  'certificate.weak-key': {
    title: 'Chave criptografica curta demais',
    what: 'A chave RSA tem {{bits}} bits.',
    impact:
      'Chaves RSA abaixo de 2048 bits sao consideradas quebraveis com poder computacional ' +
      'atual. A criptografia existe, mas nao entrega a protecao que aparenta.',
    howToFix: 'Gere uma nova chave de 2048 bits ou mais (ou uma chave EC de 256 bits) e reemita o certificado.',
    docs: [{ label: 'NIST SP 800-57', url: 'https://csrc.nist.gov/publications/detail/sp/800-57-part-1/rev-5/final' }],
  },
  'certificate.long-validity': {
    title: 'Certificado com validade muito longa',
    what: 'O certificado vale por {{days}} dias.',
    impact:
      'Certificados de vida longa demoram mais a sair de circulacao quando a chave vaza. Desde ' +
      '2020 o limite aceito pelos navegadores e 398 dias.',
    howToFix: 'Use certificados de validade curta com renovacao automatica.',
    docs: [{ label: "Let's Encrypt", url: 'https://letsencrypt.org/docs/' }],
  },

  /* ------------------------------------------------------------ Headers -- */
  'headers.csp.missing': {
    title: 'Content Security Policy ausente',
    what: 'Sua aplicacao nao informa ao navegador quais scripts podem ser executados.',
    impact:
      'Sem [[csp|Content Security Policy]], o navegador executa qualquer script que apareca na ' +
      'pagina — inclusive um injetado por um atacante. Isso aumenta significativamente o risco ' +
      'de [[xss|ataques XSS]], em que alguem rouba a sessao de login dos seus clientes ou ' +
      'captura o que eles digitam num formulario de pagamento.',
    howToFix:
      'Adicione o cabecalho Content-Security-Policy nas respostas do servidor. Comece com uma ' +
      'politica restritiva e va liberando o que o site realmente usa. Para nao arriscar quebrar ' +
      'nada, e possivel comecar com Content-Security-Policy-Report-Only, que apenas relata sem bloquear.',
    docs: [
      {
        label: 'MDN — Content-Security-Policy',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy',
      },
      { label: 'CSP Evaluator (Google)', url: 'https://csp-evaluator.withgoogle.com/' },
    ],
  },
  'headers.csp.unsafe-inline': {
    title: "CSP permite scripts inline ('unsafe-inline')",
    what: "A politica inclui [[unsafe-inline|'unsafe-inline']] para scripts.",
    impact:
      "O 'unsafe-inline' desliga justamente a protecao que o CSP deveria dar. Com ele, um script " +
      'injetado na pagina roda normalmente — que e exatamente o cenario de [[xss|XSS]] que o CSP ' +
      'existe para impedir. Na pratica, e ter a politica sem ter a protecao.',
    howToFix:
      'Substitua o unsafe-inline por [[nonce|nonces]] ou hashes. Cada script legitimo recebe um ' +
      'valor aleatorio unico por requisicao, e o navegador so executa quem tiver esse valor.',
    docs: [
      {
        label: 'MDN — CSP: script-src',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy/script-src',
      },
    ],
  },
  'headers.csp.unsafe-inline-with-nonce': {
    title: "CSP tem 'unsafe-inline' junto com nonce",
    what: "A politica declara 'unsafe-inline', mas tambem usa [[nonce|nonce]] ou hash.",
    impact:
      "Navegadores modernos IGNORAM o 'unsafe-inline' quando ha um nonce ou hash presente, entao " +
      'sua protecao real esta em pe. O risco fica restrito a navegadores antigos, que respeitam ' +
      'o unsafe-inline e perdem a protecao.',
    howToFix:
      "Se voce nao precisa suportar navegadores antigos, remova o 'unsafe-inline' — ele so " +
      'confunde quem le a politica.',
    docs: [
      {
        label: 'MDN — CSP: script-src',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy/script-src',
      },
    ],
  },
  'headers.csp.unsafe-eval': {
    title: "CSP permite 'unsafe-eval'",
    what: "A politica permite eval() e construcoes equivalentes.",
    impact:
      'O eval() transforma texto em codigo executavel. Se qualquer texto vindo do usuario chegar ' +
      'ate ele, vira execucao de codigo dentro da sua pagina.',
    howToFix:
      'Remova o unsafe-eval e ajuste as bibliotecas que dependem dele. Muitas oferecem uma versao ' +
      'compativel com CSP.',
    docs: [
      {
        label: 'MDN — Content-Security-Policy',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy',
      },
    ],
  },
  'headers.csp.wildcard-source': {
    title: 'CSP aceita scripts de qualquer origem',
    what: 'A politica permite a origem {{source}} para scripts.',
    impact:
      'Liberar "*", "http:" ou "data:" significa que qualquer servidor da internet pode fornecer ' +
      'codigo para sua pagina. A politica existe, mas nao restringe nada de util.',
    howToFix: 'Liste explicitamente os dominios de onde seus scripts vem.',
    docs: [{ label: 'CSP Evaluator (Google)', url: 'https://csp-evaluator.withgoogle.com/' }],
  },
  'headers.csp.no-default-src': {
    title: 'CSP sem default-src nem script-src',
    what: 'A politica nao define uma origem padrao para os recursos.',
    impact:
      'O default-src e a rede de seguranca do CSP: ele cobre tudo que voce nao listou ' +
      'explicitamente. Sem ele, tipos de recurso nao mencionados ficam completamente liberados.',
    howToFix: "Adicione default-src 'self' como base e va abrindo excecoes conforme a necessidade.",
    docs: [
      {
        label: 'MDN — CSP: default-src',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy/default-src',
      },
    ],
  },
  'headers.csp.no-frame-ancestors': {
    title: 'CSP sem frame-ancestors',
    what: 'A politica nao define quem pode embutir seu site num iframe.',
    impact:
      'Sem [[frame-ancestors|frame-ancestors]], seu site pode ser carregado dentro da pagina de ' +
      'outra pessoa e usado num golpe de [[clickjacking|clickjacking]]: o visitante pensa que ' +
      'esta clicando num lugar, mas o clique vai para a sua aplicacao, por baixo.',
    howToFix: "Adicione frame-ancestors 'none' — ou 'self', se o proprio site usa iframes.",
    docs: [
      {
        label: 'MDN — CSP: frame-ancestors',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors',
      },
    ],
  },
  'headers.csp.report-only-only': {
    title: 'CSP apenas em modo de relatorio',
    what: 'Existe Content-Security-Policy-Report-Only, mas nao existe a versao que bloqueia.',
    impact:
      'O modo somente-relatorio avisa voce sobre violacoes, mas nao impede nada. E o passo certo ' +
      'para testar uma politica antes de ativar — desde que nao pare por aqui.',
    howToFix:
      'Quando os relatorios estiverem limpos, publique a mesma politica no cabecalho ' +
      'Content-Security-Policy para que passe a valer de fato.',
    docs: [
      {
        label: 'MDN — CSP-Report-Only',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Content-Security-Policy-Report-Only',
      },
    ],
  },
  'headers.hsts.missing': {
    title: 'HSTS ausente',
    what: 'O site nao envia o cabecalho Strict-Transport-Security.',
    impact:
      'Sem [[hsts|HSTS]], a primeira visita de alguem que digita apenas "seusite.com.br" comeca ' +
      'em HTTP sem criptografia. Nesse instante, alguem na mesma rede pode interceptar e impedir ' +
      'que a conexao vire HTTPS — um ataque conhecido como SSL stripping. O HSTS instrui o ' +
      'navegador a nunca mais tentar HTTP nesse dominio.',
    howToFix:
      'Adicione o cabecalho com validade de pelo menos um ano. Confirme antes que todos os ' +
      'subdominios funcionam em HTTPS, porque o includeSubDomains vale para todos eles.',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.hsts.short-max-age': {
    title: 'HSTS com validade curta demais',
    what: 'O max-age esta em {{maxAge}} segundos.',
    impact:
      'Uma validade curta significa que o navegador esquece a instrucao rapido, e o visitante ' +
      'volta a ficar exposto na proxima visita. O efeito protetor fica quase nulo.',
    howToFix: 'Use max-age=31536000 (um ano).',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.hsts.medium-max-age': {
    title: 'HSTS poderia durar mais',
    what: 'O max-age esta em {{maxAge}} segundos, abaixo do recomendado de um ano.',
    impact: 'A protecao funciona, mas expira antes do ideal para quem visita o site com pouca frequencia.',
    howToFix: 'Aumente para max-age=31536000.',
    docs: [{ label: 'HSTS Preload', url: 'https://hstspreload.org/' }],
  },
  'headers.hsts.no-include-subdomains': {
    title: 'HSTS nao cobre os subdominios',
    what: 'O cabecalho nao inclui a diretiva includeSubDomains.',
    impact:
      'Seus subdominios continuam aceitando HTTP. Um atacante pode usar um subdominio esquecido ' +
      'para plantar cookies que afetam o dominio principal.',
    howToFix:
      'Acrescente includeSubDomains — mas confirme antes que TODOS os subdominios ja funcionam ' +
      'em HTTPS, porque a diretiva vale para todos de uma vez.',
    docs: [{ label: 'HSTS Preload', url: 'https://hstspreload.org/' }],
  },
  'headers.hsts.http-only': {
    title: 'HSTS enviado apenas na resposta HTTP',
    what: 'Encontramos Strict-Transport-Security na resposta em texto claro, mas nao na resposta HTTPS.',
    impact:
      'Navegadores IGNORAM o HSTS recebido por HTTP, justamente porque uma conexao sem ' +
      'criptografia pode ter sido alterada no caminho. Na pratica, esse cabecalho nao esta ' +
      'protegendo ninguem.',
    howToFix: 'Envie o cabecalho nas respostas HTTPS.',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.xfo.missing': {
    title: 'Protecao contra clickjacking ausente',
    what: 'Nao ha [[x-frame-options|X-Frame-Options]] nem frame-ancestors no CSP.',
    impact:
      'Seu site pode ser embutido num iframe invisivel sobre a pagina de um golpista. O visitante ' +
      've um botao inofensivo, clica, e o clique na verdade aciona uma acao dentro da sua ' +
      'aplicacao — trocar uma senha, autorizar um pagamento. Isso e [[clickjacking|clickjacking]].',
    howToFix: "Adicione X-Frame-Options: DENY, ou frame-ancestors 'none' no CSP (que e o mecanismo moderno).",
    docs: [
      {
        label: 'MDN — X-Frame-Options',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/X-Frame-Options',
      },
    ],
  },
  'headers.xfo.invalid': {
    title: 'X-Frame-Options com valor invalido',
    what: 'O valor enviado e "{{value}}".',
    impact:
      'Apenas DENY e SAMEORIGIN sao aceitos. O valor ALLOW-FROM foi removido de todos os ' +
      'navegadores, entao um cabecalho com ele nao protege nada — mas passa a impressao de que protege.',
    howToFix: "Use DENY ou SAMEORIGIN. Para liberar dominios especificos, use frame-ancestors no CSP.",
    docs: [
      {
        label: 'MDN — X-Frame-Options',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/X-Frame-Options',
      },
    ],
  },
  'headers.nosniff.missing': {
    title: 'X-Content-Type-Options ausente',
    what: 'O site nao envia [[x-content-type-options|X-Content-Type-Options: nosniff]].',
    impact:
      'Sem esse cabecalho, o navegador tenta adivinhar o tipo de um arquivo pelo conteudo, em vez ' +
      'de confiar no que voce declarou — comportamento chamado [[mime-sniffing|MIME sniffing]]. ' +
      'Um arquivo enviado por um usuario como se fosse imagem pode acabar sendo executado como ' +
      'script, virando um [[xss|XSS]].',
    howToFix: 'Adicione X-Content-Type-Options: nosniff. Nao ha efeito colateral conhecido.',
    docs: [
      {
        label: 'MDN — X-Content-Type-Options',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/X-Content-Type-Options',
      },
    ],
  },
  'headers.referrer-policy.missing': {
    title: 'Referrer-Policy ausente',
    what: 'O site nao define uma politica de referenciador.',
    impact:
      'Quando alguem clica num link para fora, o navegador conta ao site de destino de qual ' +
      'endereco a pessoa veio — URL completa inclusive. Se suas URLs tem identificadores de ' +
      'pedido, tokens ou dados de cliente, isso vaza para terceiros.',
    howToFix: 'Adicione [[referrer-policy|Referrer-Policy]]: strict-origin-when-cross-origin.',
    docs: [
      {
        label: 'MDN — Referrer-Policy',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Referrer-Policy',
      },
    ],
  },
  'headers.referrer-policy.weak': {
    title: 'Referrer-Policy permissiva',
    what: 'A politica configurada e "{{value}}".',
    impact: 'Esse valor deixa a URL completa vazar para sites externos, inclusive parametros sensiveis.',
    howToFix: 'Troque por strict-origin-when-cross-origin.',
    docs: [
      {
        label: 'MDN — Referrer-Policy',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers/Referrer-Policy',
      },
    ],
  },
  'headers.permissions-policy.missing': {
    title: 'Permissions-Policy ausente',
    what: 'O site nao restringe o acesso a recursos do dispositivo.',
    impact:
      'Sem [[permissions-policy|Permissions-Policy]], scripts de terceiros embutidos na sua ' +
      'pagina — inclusive de anuncios e widgets — podem pedir camera, microfone e localizacao em ' +
      'nome do seu site.',
    howToFix: 'Declare explicitamente o que sua aplicacao usa e bloqueie o resto.',
    docs: [
      {
        label: 'MDN — Permissions-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy',
      },
    ],
  },
  'headers.coop.missing': {
    title: 'Cross-Origin-Opener-Policy ausente',
    what: 'O site nao isola seu contexto de navegacao.',
    impact:
      'Sem [[coop|COOP]], uma pagina aberta a partir da sua mantem uma referencia de volta para ' +
      'ela, o que permite certos ataques de vazamento entre sites ([[xs-leaks|XS-Leaks]]).',
    howToFix: 'Adicione Cross-Origin-Opener-Policy: same-origin.',
    docs: [
      {
        label: 'MDN — Cross-Origin-Opener-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy',
      },
    ],
  },
  'headers.coep.missing': {
    title: 'Cross-Origin-Embedder-Policy ausente',
    what: 'O site nao exige autorizacao explicita para recursos de outras origens.',
    impact:
      'E um endurecimento avancado. Junto com o [[coop|COOP]], habilita isolamento de origem ' +
      'completo. A ausencia nao e um problema para a maioria dos sites institucionais.',
    howToFix:
      'Se sua aplicacao precisa de isolamento (por exemplo, para usar SharedArrayBuffer), ' +
      'adicione Cross-Origin-Embedder-Policy: require-corp. Cuidado: pode quebrar recursos externos.',
    docs: [
      {
        label: 'MDN — Cross-Origin-Embedder-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy',
      },
    ],
  },
  'headers.disclosure.server-version': {
    title: 'Versao do servidor exposta',
    what: 'O cabecalho Server informa "{{value}}".',
    impact:
      'Nao e uma vulnerabilidade por si so. Mas publicar a versao exata facilita a vida de quem ' +
      'varre a internet procurando servidores com falhas conhecidas: seu site aparece na lista ' +
      'automaticamente, sem ninguem precisar testar nada.',
    howToFix: 'Configure o servidor para omitir a versao (no nginx, server_tokens off).',
    docs: [
      { label: 'OWASP — Fingerprinting', url: 'https://owasp.org/www-project-web-security-testing-guide/' },
    ],
  },
  'headers.disclosure.powered-by': {
    title: 'Tecnologia exposta no X-Powered-By',
    what: 'O cabecalho X-Powered-By informa "{{value}}".',
    impact:
      'Revela a tecnologia e muitas vezes a versao exata da aplicacao, ajudando a direcionar ' +
      'ataques automatizados. Nao traz nenhum beneficio.',
    howToFix: 'Remova o cabecalho na configuracao da aplicacao ou do proxy reverso.',
    docs: [
      { label: 'OWASP — Security Headers', url: 'https://owasp.org/www-project-secure-headers/' },
    ],
  },
  'headers.redirect.missing': {
    title: 'O site nao redireciona HTTP para HTTPS',
    what: 'Acessar a versao sem criptografia nao leva o visitante para a versao segura.',
    impact:
      'Quem digitar o endereco sem "https://" continua navegando em texto claro. Tudo que for ' +
      'digitado — senha, dados de cartao, mensagem de contato — trafega legivel para qualquer um ' +
      'na mesma rede. E o cenario classico de [[mitm|interceptacao]] em Wi-Fi publico.',
    howToFix:
      'Configure um [[redirect-https|redirecionamento permanente (301)]] de todo o trafego HTTP ' +
      'para HTTPS, e depois adicione o [[hsts|HSTS]] para que o navegador nem tente HTTP nas ' +
      'proximas visitas.',
    docs: [
      {
        label: 'MDN — Redirecionamentos HTTP',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Redirections',
      },
    ],
  },
  'headers.redirect.temporary': {
    title: 'Redirecionamento HTTP->HTTPS e temporario',
    what: 'O redirecionamento usa o status {{status}} em vez de 301 ou 308.',
    impact:
      'Funciona, mas o navegador nao memoriza a instrucao e refaz o pedido em HTTP toda vez. ' +
      'Cada visita tem uma pequena janela de exposicao.',
    howToFix: 'Troque para 301 (permanente) e adicione HSTS.',
    docs: [
      {
        label: 'MDN — Redirecionamentos HTTP',
        url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Redirections',
      },
    ],
  },

  /* -------------------------------------------------------------- Geral -- */
  'notice.cdn.detected': {
    title: 'Este dominio usa uma CDN',
    what: 'Detectamos {{provider}} na frente do seu servidor.',
    impact:
      'Importante para interpretar o relatorio: a configuracao de TLS, os cabecalhos e a ' +
      'localizacao que mostramos referem-se a BORDA DA CDN, nao ao servidor da sua empresa. ' +
      'Se algum item aparecer como problema, provavelmente a correcao esta no painel da CDN, e ' +
      'nao no seu servidor.',
    howToFix: 'Ajuste as configuracoes apontadas diretamente no painel do provedor de CDN.',
    docs: [],
  },
  'notice.waf.blocked': {
    title: 'O servidor bloqueou parte da analise',
    what: 'Recebemos o status {{status}}, tipico de firewall de aplicacao ou protecao anti-bot.',
    impact:
      'Isto NAO significa que seu site seja inseguro. Significa que nao conseguimos avaliar essa ' +
      'parte. As categorias afetadas ficam de fora da nota, em vez de serem penalizadas.',
    howToFix:
      'Se voce quiser um relatorio completo, e possivel liberar temporariamente o User-Agent do ' +
      'OpenSec nas regras do seu firewall.',
    docs: [],
  },
} satisfies Record<FindingId, FindingCopy>;
