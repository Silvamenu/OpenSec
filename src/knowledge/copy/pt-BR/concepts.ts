import type { ConceptId } from '@/knowledge/concepts';
import type { ConceptCopy } from '@/knowledge/types';

const MDN = 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Headers';

/**
 * Glossario em portugues. Cada conceito alimenta quatro superficies com o mesmo
 * dado: tooltip, artigo da aba Aprender, "veja tambem" e o painel de correlacao.
 */
export const CONCEPTS_PT_BR = {
  https: {
    term: 'HTTPS',
    aliases: ['SSL', 'conexao segura', 'cadeado'],
    short:
      'A versao criptografada do HTTP. E o que garante que ninguem no caminho consiga ler nem ' +
      'alterar o que trafega entre o navegador e o servidor.',
    full:
      'HTTPS e HTTP rodando dentro de um tunel criptografado montado pelo [[tls|TLS]]. Ele entrega ' +
      'tres garantias: confidencialidade (ninguem le), integridade (ninguem altera sem que se ' +
      'perceba) e autenticidade (voce esta falando com quem pensa que esta, comprovado pelo ' +
      '[[certificate|certificado]]).\n\n' +
      'O cadeado do navegador indica apenas que o tunel existe e que o certificado e valido. Ele ' +
      'nao diz nada sobre a empresa ser confiavel — sites de golpe tambem usam HTTPS.',
    example: 'https://empresa.com.br',
    resources: [
      { kind: 'article', url: 'https://developer.mozilla.org/pt-BR/docs/Glossary/HTTPS', label: 'MDN — HTTPS' },
      {
        kind: 'video',
        url: 'https://www.youtube.com/watch?v=0TLDCcSMbHo',
        label: 'Como o HTTPS funciona (em ingles)',
      },
    ],
  },
  tls: {
    term: 'TLS',
    aliases: ['Transport Layer Security', 'SSL'],
    short: 'O protocolo de criptografia que sustenta o HTTPS. Sucessor do antigo SSL.',
    full:
      'O TLS negocia, no inicio de cada conexao, qual versao do protocolo e qual conjunto de ' +
      'algoritmos serao usados. Esse aperto de mao inicial e onde muita coisa pode dar errado: se ' +
      'o servidor ainda aceita versoes antigas, um atacante pode forcar a conexao a usar a mais ' +
      'fraca disponivel.\n\n' +
      'Versoes em uso hoje: [[tls-1-2|TLS 1.2]] (seguro quando bem configurado) e ' +
      '[[tls-1-3|TLS 1.3]] (mais rapido e seguro por padrao). As versoes 1.0 e 1.1 estao ' +
      'formalmente descontinuadas.',
    resources: [
      { kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8446', label: 'RFC 8446 — TLS 1.3' },
      { kind: 'article', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS', label: 'Mozilla — Server Side TLS' },
    ],
  },
  'tls-1-0': {
    term: 'TLS 1.0',
    aliases: ['TLSv1'],
    short: 'Versao de 1999 do protocolo TLS, com falhas conhecidas e sem correcao possivel.',
    full:
      'O TLS 1.0 e vulneravel a ataques como BEAST e POODLE, que exploram falhas no proprio ' +
      'desenho do protocolo — nao ha patch que resolva. Foi descontinuado pela RFC 8996 em 2021 e ' +
      'e proibido pelo PCI-DSS para quem processa cartao.\n\n' +
      'Manter o TLS 1.0 ativo nao beneficia nenhum visitante moderno: todos os navegadores atuais ' +
      'ja usam versoes mais novas. Ele so serve para permitir que um atacante force a conexao a ' +
      'descer de nivel.',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8996', label: 'RFC 8996' }],
  },
  'tls-1-2': {
    term: 'TLS 1.2',
    aliases: ['TLSv1.2'],
    short: 'Versao de 2008, ainda considerada segura quando configurada corretamente.',
    full:
      'O TLS 1.2 e hoje o minimo aceitavel. Ele permite tanto configuracoes seguras quanto ' +
      'inseguras, entao a qualidade depende de quais cifras o servidor aceita — em particular, se ' +
      'oferece [[forward-secrecy|forward secrecy]].',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc5246', label: 'RFC 5246' }],
  },
  'tls-1-3': {
    term: 'TLS 1.3',
    aliases: ['TLSv1.3'],
    short: 'Versao mais recente: mais rapida e segura por padrao.',
    full:
      'O TLS 1.3 removeu do protocolo todos os algoritmos considerados fracos, entao nao existe ' +
      '"TLS 1.3 mal configurado" da mesma forma que existe no 1.2. Alem disso reduziu o aperto de ' +
      'mao de duas viagens de ida e volta para uma, deixando as conexoes visivelmente mais rapidas. ' +
      'Todas as suas cifras oferecem [[forward-secrecy|forward secrecy]] obrigatoriamente.',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8446', label: 'RFC 8446' }],
  },
  'forward-secrecy': {
    term: 'Forward secrecy',
    aliases: ['PFS', 'sigilo futuro', 'perfect forward secrecy'],
    short:
      'Propriedade em que cada conexao usa uma chave temporaria, de modo que o trafego passado ' +
      'continua protegido mesmo se a chave do servidor vazar depois.',
    full:
      'Sem forward secrecy, todo o trafego e protegido pela mesma chave privada de longo prazo. ' +
      'Quem gravar as conexoes criptografadas hoje e obtiver essa chave daqui a dois anos consegue ' +
      'decifrar tudo retroativamente.\n\n' +
      'Com forward secrecy, cada sessao negocia uma chave efemera que e descartada ao final. ' +
      'Vazar a chave do servidor compromete conexoes futuras, mas nao as passadas. As cifras que ' +
      'entregam isso comecam com ECDHE ou DHE.',
    resources: [
      { kind: 'article', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS', label: 'Mozilla — Server Side TLS' },
    ],
  },
  mitm: {
    term: 'Man-in-the-middle',
    aliases: ['MITM', 'interceptacao', 'homem no meio'],
    short:
      'Ataque em que alguem se posiciona entre o visitante e o servidor, podendo ler e alterar o ' +
      'que passa.',
    full:
      'O cenario tipico e uma rede Wi-Fi publica: o atacante controla o roteador e intercepta as ' +
      'conexoes. Sem criptografia, ele le senhas e dados de cartao em texto puro. Com criptografia ' +
      'mal configurada, ele pode forcar a conexao a usar uma versao fraca do [[tls|TLS]] e ' +
      'conseguir o mesmo resultado.\n\n' +
      'As defesas principais sao: [[https|HTTPS]] em todo o site, ' +
      '[[redirect-https|redirecionamento de HTTP para HTTPS]], [[hsts|HSTS]] para que o navegador ' +
      'nem tente HTTP, e um [[certificate|certificado]] valido emitido por uma [[ca|CA]] confiavel.',
    resources: [
      {
        kind: 'article',
        url: 'https://owasp.org/www-community/attacks/Manipulator-in-the-middle_attack',
        label: 'OWASP — MITM',
      },
    ],
  },
  'redirect-https': {
    term: 'Redirecionamento HTTP → HTTPS',
    aliases: ['redirect 301', 'forcar HTTPS'],
    short: 'Configuracao que envia automaticamente quem acessa por HTTP para a versao criptografada.',
    full:
      'Quase ninguem digita "https://" ao acessar um site. Sem redirecionamento, essa primeira ' +
      'requisicao vai em texto claro e pode ser interceptada.\n\n' +
      'Use o status 301 (permanente), nao 302: o 301 e memorizado pelo navegador, o 302 nao. ' +
      'Mesmo assim, o redirecionamento sozinho deixa uma janela — a primeira requisicao ainda sai ' +
      'em HTTP. Por isso ele e complementado pelo [[hsts|HSTS]].',
    example: 'return 301 https://$host$request_uri;',
    resources: [
      { kind: 'article', url: 'https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Redirections', label: 'MDN — Redirecionamentos' },
    ],
  },
  certificate: {
    term: 'Certificado digital',
    aliases: ['certificado SSL', 'certificado TLS'],
    short:
      'Documento eletronico que comprova que aquele servidor realmente pertence ao dominio que diz ser.',
    full:
      'O certificado liga um dominio a uma chave criptografica, e essa ligacao e assinada por uma ' +
      '[[ca|autoridade certificadora]] em que os navegadores confiam. E o que impede alguem de se ' +
      'passar pelo seu site.\n\n' +
      'Os pontos que costumam falhar: validade vencida, dominio fora da lista de nomes ' +
      '([[san|SAN]]), [[certificate-chain|cadeia incompleta]] e assinatura com algoritmo fraco ' +
      'como [[sha1|SHA-1]].',
    resources: [{ kind: 'article', url: "https://letsencrypt.org/pt-br/how-it-works/", label: "Let's Encrypt" }],
  },
  'certificate-chain': {
    term: 'Cadeia de certificados',
    aliases: ['chain', 'certificados intermediarios', 'fullchain'],
    short:
      'Sequencia de certificados que liga o do seu site ate uma autoridade raiz em que o navegador confia.',
    full:
      'Autoridades raiz nao assinam certificados de site diretamente: elas assinam intermediarias, ' +
      'que assinam os finais. O navegador precisa conseguir percorrer esse caminho inteiro.\n\n' +
      'O erro classico e o servidor enviar so o certificado do site, sem os intermediarios. ' +
      'Navegadores de desktop costumam buscar o que falta sozinhos e o problema passa ' +
      'despercebido — mas apps de celular e clientes de API falham. Por isso configure sempre o ' +
      'arquivo fullchain.pem, e nao o cert.pem.',
    resources: [{ kind: 'article', url: 'https://www.ssllabs.com/ssltest/', label: 'SSL Labs' }],
  },
  ca: {
    term: 'Autoridade Certificadora',
    aliases: ['CA', 'Certificate Authority'],
    short: 'Organizacao em que os navegadores confiam para emitir certificados.',
    full:
      'Uma CA verifica que quem pede um certificado realmente controla o dominio, e entao assina o ' +
      '[[certificate|certificado]]. Navegadores e sistemas operacionais trazem uma lista embutida ' +
      "de CAs confiaveis.\n\n" +
      "A Let's Encrypt tornou esse processo gratuito e automatico, o que eliminou o custo como " +
      'desculpa para nao usar HTTPS.',
    resources: [{ kind: 'article', url: 'https://letsencrypt.org/pt-br/', label: "Let's Encrypt" }],
  },
  'self-signed': {
    term: 'Certificado autoassinado',
    aliases: ['self-signed'],
    short: 'Certificado emitido pelo proprio servidor, sem validacao de uma autoridade externa.',
    full:
      'Um certificado autoassinado criptografa a conexao normalmente, mas nao prova nada sobre a ' +
      'identidade do servidor — qualquer pessoa pode gerar um dizendo ser o seu site.\n\n' +
      'Por isso o navegador exibe um aviso grave. Em ambiente de producao ele nao deve ser usado; ' +
      'em desenvolvimento interno, e aceitavel.',
    resources: [],
  },
  san: {
    term: 'SAN (Subject Alternative Name)',
    aliases: ['nomes alternativos', 'subject alternative name'],
    short: 'A lista de dominios que um certificado cobre.',
    full:
      'Um mesmo certificado pode cobrir varios dominios, e a lista SAN e o campo que define quais. ' +
      'Se o dominio acessado nao esta nessa lista, o navegador rejeita a conexao — mesmo que o ' +
      'certificado seja valido e emitido por uma CA confiavel.\n\n' +
      'Curingas como *.empresa.com.br cobrem exatamente um nivel: valem para loja.empresa.com.br, ' +
      'mas nao para a.b.empresa.com.br.',
    resources: [],
  },
  sha1: {
    term: 'SHA-1',
    aliases: ['algoritmo de hash fraco'],
    short: 'Algoritmo de hash considerado quebrado desde 2017.',
    full:
      'Em 2017 pesquisadores do Google produziram dois arquivos diferentes com o mesmo hash SHA-1 ' +
      '— uma colisao pratica. Para certificados, isso significa que e teoricamente viavel forjar ' +
      'um [[certificate|certificado]] que o navegador aceitaria como legitimo.\n\n' +
      'Certificados atuais devem usar SHA-256 ou superior.',
    resources: [{ kind: 'article', url: 'https://shattered.io/', label: 'SHAttered — a colisao do SHA-1' }],
  },
  hsts: {
    term: 'HSTS',
    aliases: ['Strict-Transport-Security', 'HTTP Strict Transport Security'],
    short:
      'Cabecalho que instrui o navegador a nunca mais acessar aquele dominio sem criptografia.',
    full:
      'O [[redirect-https|redirecionamento para HTTPS]] resolve quase tudo, mas deixa uma brecha: ' +
      'a primeira requisicao ainda sai em HTTP e pode ser interceptada antes de chegar ao ' +
      'redirecionamento. E o ataque de SSL stripping.\n\n' +
      'O HSTS fecha essa brecha. Depois da primeira visita bem-sucedida, o navegador passa a ' +
      'converter qualquer tentativa de HTTP para HTTPS internamente, sem sequer emitir a ' +
      'requisicao insegura.\n\n' +
      'Cuidado com o includeSubDomains: ele vale para TODOS os subdominios de uma vez. Se algum ' +
      'ainda nao tem HTTPS, ele sai do ar.',
    example: 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    resources: [
      { kind: 'article', url: `${MDN}/Strict-Transport-Security`, label: 'MDN — HSTS' },
      { kind: 'article', url: 'https://hstspreload.org/', label: 'HSTS Preload' },
    ],
  },
  preload: {
    term: 'HSTS Preload',
    aliases: ['lista de preload'],
    short: 'Lista embutida nos navegadores com dominios que so podem ser acessados por HTTPS.',
    full:
      'O [[hsts|HSTS]] normal so protege a partir da segunda visita — a primeira ainda pode ser ' +
      'interceptada. A lista de preload resolve isso: dominios inscritos ja vem marcados dentro do ' +
      'proprio navegador, entao nem a primeira visita usa HTTP.\n\n' +
      'A inscricao e praticamente irreversivel a curto prazo: sair da lista leva meses. So se ' +
      'inscreva quando tiver certeza de que todo o dominio e seus subdominios ficarao em HTTPS ' +
      'permanentemente.',
    resources: [{ kind: 'article', url: 'https://hstspreload.org/', label: 'hstspreload.org' }],
  },
  csp: {
    term: 'Content Security Policy',
    aliases: ['CSP', 'politica de seguranca de conteudo'],
    short:
      'Cabecalho que declara ao navegador de quais origens ele pode carregar scripts, estilos e ' +
      'outros recursos.',
    full:
      'Sem CSP, o navegador executa qualquer script que apareca no HTML — inclusive um injetado por ' +
      'um atacante. O CSP inverte essa logica: em vez de permitir tudo, ele estabelece uma lista ' +
      'do que e aceitavel, e o navegador bloqueia o resto.\n\n' +
      'E a defesa mais eficaz contra [[xss|XSS]], mas so quando bem configurada. Dois erros comuns ' +
      'anulam a protecao: incluir [[unsafe-inline|unsafe-inline]] e liberar origens curinga.\n\n' +
      'Como uma politica restritiva pode quebrar o site, a pratica recomendada e comecar com o ' +
      'cabecalho Content-Security-Policy-Report-Only, que apenas relata violacoes, e so depois ' +
      'ativar a versao que bloqueia.',
    example: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'",
    resources: [
      { kind: 'article', url: `${MDN}/Content-Security-Policy`, label: 'MDN — CSP' },
      { kind: 'article', url: 'https://csp-evaluator.withgoogle.com/', label: 'CSP Evaluator (Google)' },
    ],
  },
  'unsafe-inline': {
    term: "'unsafe-inline'",
    aliases: ['scripts inline'],
    short: "Valor de CSP que permite scripts escritos direto no HTML — e que anula boa parte da protecao.",
    full:
      'Um script injetado num ataque de [[xss|XSS]] aparece exatamente como um script inline. ' +
      "Entao autorizar 'unsafe-inline' e autorizar justamente o que o [[csp|CSP]] deveria bloquear.\n\n" +
      'A alternativa correta e usar [[nonce|nonces]] ou hashes: cada script legitimo recebe uma ' +
      'marca que o atacante nao tem como adivinhar.\n\n' +
      "Detalhe importante: quando ha um nonce presente, navegadores modernos IGNORAM o " +
      "'unsafe-inline'. Nesse caso a protecao real esta em pe, e o risco fica restrito a " +
      'navegadores antigos.',
    resources: [{ kind: 'article', url: `${MDN}/Content-Security-Policy/script-src`, label: 'MDN — script-src' }],
  },
  nonce: {
    term: 'Nonce',
    aliases: ['number used once'],
    short: 'Valor aleatorio, gerado a cada requisicao, que marca quais scripts sao legitimos.',
    full:
      'O servidor gera um valor aleatorio novo a cada carregamento da pagina, coloca-o no ' +
      '[[csp|CSP]] e tambem no atributo nonce de cada script legitimo. O navegador so executa ' +
      'scripts cuja marca corresponde.\n\n' +
      'Como o valor muda a cada requisicao, um atacante que injete um script nao tem como adivinhar ' +
      'a marca da vez. E o substituto correto para o [[unsafe-inline|unsafe-inline]].\n\n' +
      'Requisito critico: o nonce precisa ser criptograficamente aleatorio e diferente a cada ' +
      'requisicao. Um valor fixo nao protege nada.',
    example: "Content-Security-Policy: script-src 'nonce-r4nd0m'",
    resources: [{ kind: 'article', url: `${MDN}/Content-Security-Policy/script-src`, label: 'MDN — script-src' }],
  },
  xss: {
    term: 'XSS (Cross-Site Scripting)',
    aliases: ['cross-site scripting', 'injecao de script'],
    short:
      'Ataque em que codigo malicioso e injetado numa pagina e executado no navegador de quem a visita.',
    full:
      'Se sua aplicacao exibe algo digitado por um usuario sem tratar o conteudo — um comentario, ' +
      'um nome, um campo de busca — alguem pode digitar codigo em vez de texto. Esse codigo passa ' +
      'a rodar no navegador de todos que virem a pagina.\n\n' +
      'O impacto pratico: roubo da sessao de login (o atacante entra como se fosse o cliente), ' +
      'captura do que e digitado em formularios de pagamento, e alteracao do conteudo exibido.\n\n' +
      'A defesa tem duas camadas: tratar corretamente toda entrada de usuario na aplicacao, e usar ' +
      '[[csp|CSP]] como rede de seguranca para o caso de a primeira camada falhar.',
    resources: [
      { kind: 'article', url: 'https://owasp.org/www-community/attacks/xss/', label: 'OWASP — XSS' },
    ],
  },
  clickjacking: {
    term: 'Clickjacking',
    aliases: ['sequestro de clique', 'UI redressing'],
    short:
      'Golpe em que seu site e carregado invisivel sobre outra pagina, fazendo o visitante clicar ' +
      'sem saber onde clica.',
    full:
      'O atacante monta uma pagina propria e carrega o seu site dentro dela num iframe transparente. ' +
      'O visitante ve um botao atraente — "clique para ganhar" — e clica. O clique atravessa e ' +
      'aciona um botao real dentro da sua aplicacao: autorizar um pagamento, mudar uma ' +
      'configuracao, confirmar uma exclusao.\n\n' +
      'Como a sessao da vitima esta ativa, a acao e executada com a permissao dela. A defesa e ' +
      'proibir que o site seja embutido, com [[frame-ancestors|frame-ancestors]] ou ' +
      '[[x-frame-options|X-Frame-Options]].',
    resources: [
      { kind: 'article', url: 'https://owasp.org/www-community/attacks/Clickjacking', label: 'OWASP — Clickjacking' },
    ],
  },
  'x-frame-options': {
    term: 'X-Frame-Options',
    aliases: ['XFO'],
    short: 'Cabecalho antigo que impede o site de ser carregado dentro de um iframe.',
    full:
      'Aceita apenas dois valores uteis: DENY (ninguem pode embutir) e SAMEORIGIN (so o proprio ' +
      'site pode). O valor ALLOW-FROM existiu, mas foi removido de todos os navegadores — usa-lo ' +
      'hoje equivale a nao ter protecao alguma.\n\n' +
      'Foi substituido pelo [[frame-ancestors|frame-ancestors]] do CSP, que e mais flexivel. Na ' +
      'pratica, manter os dois e a abordagem mais compativel.',
    example: 'X-Frame-Options: DENY',
    resources: [{ kind: 'article', url: `${MDN}/X-Frame-Options`, label: 'MDN — X-Frame-Options' }],
  },
  'frame-ancestors': {
    term: 'frame-ancestors',
    aliases: ['CSP frame-ancestors'],
    short: 'Diretiva de CSP que define quem pode embutir seu site num iframe.',
    full:
      'E o mecanismo moderno de protecao contra [[clickjacking|clickjacking]], e substitui o ' +
      '[[x-frame-options|X-Frame-Options]]. Quando os dois estao presentes, navegadores atuais ' +
      'obedecem ao frame-ancestors e ignoram o X-Frame-Options.\n\n' +
      'Diferente do cabecalho antigo, aceita uma lista de origens permitidas, o que resolve o caso ' +
      'de parceiros que precisam embutir seu conteudo.',
    example: "Content-Security-Policy: frame-ancestors 'none'",
    resources: [
      { kind: 'article', url: `${MDN}/Content-Security-Policy/frame-ancestors`, label: 'MDN — frame-ancestors' },
    ],
  },
  'mime-sniffing': {
    term: 'MIME sniffing',
    aliases: ['content sniffing', 'adivinhacao de tipo'],
    short: 'Comportamento em que o navegador adivinha o tipo de um arquivo em vez de confiar no declarado.',
    full:
      'Historicamente muitos servidores declaravam tipos errados, entao os navegadores passaram a ' +
      'inspecionar o conteudo e decidir por conta propria. Isso vira um problema de seguranca ' +
      'quando um arquivo enviado por um usuario e interpretado como algo diferente do esperado.\n\n' +
      'Exemplo concreto: um arquivo enviado como imagem de perfil, mas que contem codigo HTML. Se ' +
      'o navegador decidir trata-lo como HTML, o codigo executa — virando um [[xss|XSS]].\n\n' +
      'O cabecalho [[x-content-type-options|X-Content-Type-Options: nosniff]] desativa esse ' +
      'comportamento.',
    resources: [{ kind: 'article', url: `${MDN}/X-Content-Type-Options`, label: 'MDN — nosniff' }],
  },
  'x-content-type-options': {
    term: 'X-Content-Type-Options',
    aliases: ['nosniff'],
    short: 'Cabecalho que manda o navegador respeitar o tipo declarado, sem tentar adivinhar.',
    full:
      'Tem um unico valor valido: nosniff. Ele desativa o [[mime-sniffing|MIME sniffing]], fazendo ' +
      'o navegador confiar no Content-Type que voce declarou.\n\n' +
      'E um dos cabecalhos mais baratos de adicionar: uma linha, sem efeito colateral conhecido, ' +
      'desde que sua aplicacao declare os tipos corretamente.',
    example: 'X-Content-Type-Options: nosniff',
    resources: [{ kind: 'article', url: `${MDN}/X-Content-Type-Options`, label: 'MDN' }],
  },
  'referrer-policy': {
    term: 'Referrer-Policy',
    aliases: ['politica de referenciador'],
    short: 'Cabecalho que controla quanta informacao sobre a pagina atual e enviada ao clicar num link externo.',
    full:
      'Por padrao, ao clicar num link para outro site, o navegador informa ao destino de qual URL ' +
      'a pessoa veio — completa, com parametros. Se suas URLs carregam numero de pedido, token de ' +
      'recuperacao de senha ou identificador de cliente, esses dados vazam para terceiros, ' +
      'inclusive para servicos de analytics e anuncios.\n\n' +
      'O valor recomendado e strict-origin-when-cross-origin: envia a URL completa dentro do seu ' +
      'proprio site, mas apenas o dominio quando o destino e externo.',
    example: 'Referrer-Policy: strict-origin-when-cross-origin',
    resources: [{ kind: 'article', url: `${MDN}/Referrer-Policy`, label: 'MDN — Referrer-Policy' }],
  },
  'permissions-policy': {
    term: 'Permissions-Policy',
    aliases: ['Feature-Policy'],
    short: 'Cabecalho que declara quais recursos do dispositivo a pagina pode usar.',
    full:
      'Controla o acesso a camera, microfone, localizacao, giroscopio e outros recursos — nao so ' +
      'para o seu codigo, mas para todo script de terceiros embutido na pagina.\n\n' +
      'E relevante porque widgets, anuncios e ferramentas de analytics rodam com as mesmas ' +
      'permissoes do seu site. Declarar explicitamente o que a aplicacao usa e bloquear o resto ' +
      'limita o que esses terceiros conseguem pedir em seu nome.',
    example: 'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    resources: [
      {
        kind: 'article',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy',
        label: 'MDN — Permissions-Policy',
      },
    ],
  },
  coop: {
    term: 'Cross-Origin-Opener-Policy',
    aliases: ['COOP'],
    short: 'Cabecalho que isola sua pagina de outras janelas abertas a partir dela.',
    full:
      'Quando sua pagina abre outra janela, as duas mantem uma referencia mutua que permite certa ' +
      'interacao entre elas. Isso pode ser explorado em ataques de vazamento entre sites ' +
      '([[xs-leaks|XS-Leaks]]).\n\n' +
      'Com Cross-Origin-Opener-Policy: same-origin, essa referencia e cortada quando a outra pagina ' +
      'e de origem diferente. Junto com o [[coep|COEP]], habilita o isolamento completo de origem.',
    example: 'Cross-Origin-Opener-Policy: same-origin',
    resources: [
      {
        kind: 'article',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy',
        label: 'MDN — COOP',
      },
    ],
  },
  coep: {
    term: 'Cross-Origin-Embedder-Policy',
    aliases: ['COEP'],
    short: 'Cabecalho que exige autorizacao explicita para carregar recursos de outras origens.',
    full:
      'Com o COEP ativo, todo recurso externo — imagem, fonte, script — precisa declarar ' +
      'explicitamente que aceita ser carregado pelo seu site. E um endurecimento avancado.\n\n' +
      'Junto com o [[coop|COOP]], habilita o isolamento de origem necessario para recursos como ' +
      'SharedArrayBuffer. Cuidado: ativar sem preparo quebra recursos externos que nao enviam a ' +
      'autorizacao esperada.',
    resources: [
      {
        kind: 'article',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy',
        label: 'MDN — COEP',
      },
    ],
  },
  'xs-leaks': {
    term: 'XS-Leaks',
    aliases: ['vazamento entre sites', 'cross-site leaks'],
    short:
      'Familia de ataques que deduz informacao sobre o usuario observando efeitos colaterais entre sites.',
    full:
      'Em vez de roubar dados diretamente, um XS-Leak observa detalhes indiretos — quanto tempo uma ' +
      'requisicao levou, se uma pagina carregou ou deu erro, quantos quadros ela abriu — e deduz ' +
      'informacao a partir disso. Por exemplo: descobrir se a vitima esta logada num determinado ' +
      'servico, ou se um resultado de busca tem zero ou muitos itens.\n\n' +
      'As defesas sao os cabecalhos de isolamento: [[coop|COOP]], [[coep|COEP]] e ' +
      '[[referrer-policy|Referrer-Policy]].',
    resources: [{ kind: 'article', url: 'https://xsleaks.dev/', label: 'XS-Leaks Wiki' }],
  },
} satisfies Record<ConceptId, ConceptCopy>;
