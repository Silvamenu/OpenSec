/**
 * Explicacao de cada aresta do grafo de conceitos, em portugues.
 *
 * Chave: `${from}:${to}`, exatamente como em RELATIONS. Um teste unitario
 * garante que toda aresta declarada tem explicacao aqui e em en/relations.ts —
 * sem isso, o painel de correlacao mostraria uma seta sem texto.
 */
export const RELATIONS_PT_BR: Record<string, string> = {
  // HTTPS / TLS
  'https:tls': 'O HTTPS nao e um protocolo separado: e o HTTP transportado dentro de um tunel TLS.',
  'https:mitm':
    'Ao criptografar todo o trafego, o HTTPS impede que quem esta no meio do caminho leia ou altere ' +
    'o conteudo — que e exatamente o objetivo de um ataque man-in-the-middle.',
  'tls:certificate':
    'O TLS usa o certificado para provar a identidade do servidor. Sem certificado valido, o tunel ' +
    'ate existe, mas nao ha garantia de com quem voce esta falando.',
  'tls-1-0:mitm':
    'O TLS 1.0 tem falhas de desenho (BEAST, POODLE) que permitem a um atacante posicionado no meio ' +
    'da conexao decifrar parte do trafego. Aceita-lo abre uma porta que as versoes modernas fecham.',
  'tls-1-0:tls':
    'Manter o TLS 1.0 habilitado enfraquece toda a configuracao TLS: o atacante pode forcar a ' +
    'negociacao a cair para a versao mais fraca que o servidor aceitar.',
  'tls-1-2:tls-1-0': 'O TLS 1.2 substitui o 1.0, corrigindo as falhas estruturais que nao tinham patch.',
  'tls-1-3:tls-1-2':
    'O TLS 1.3 substitui o 1.2 removendo do protocolo todos os algoritmos fracos e reduzindo o ' +
    'aperto de mao de duas viagens para uma.',
  'tls-1-3:forward-secrecy':
    'Todas as cifras do TLS 1.3 oferecem forward secrecy obrigatoriamente — nao ha como configurar ' +
    'TLS 1.3 sem ela.',
  'forward-secrecy:mitm':
    'Com forward secrecy, gravar o trafego hoje e obter a chave do servidor depois nao basta para ' +
    'decifra-lo: cada sessao usou uma chave temporaria ja descartada.',
  'redirect-https:https':
    'O redirecionamento garante que quem digitou o endereco sem "https://" acabe na versao ' +
    'criptografada, em vez de continuar navegando em texto claro.',
  'redirect-https:mitm':
    'Sem o redirecionamento, a conexao permanece em HTTP e tudo que o visitante digita trafega ' +
    'legivel para quem estiver na mesma rede.',

  // Certificados
  'certificate:ca':
    'Um certificado so tem valor porque foi assinado por uma autoridade certificadora em que os ' +
    'navegadores confiam. E a assinatura da CA que impede qualquer um de forjar o seu.',
  'certificate-chain:ca':
    'A cadeia e o caminho que liga o certificado do seu site ate a raiz da CA. O navegador precisa ' +
    'percorrer esse caminho inteiro para confiar.',
  'certificate-chain:certificate':
    'Enviar apenas o certificado do site, sem os intermediarios da cadeia, faz clientes mais ' +
    'rigorosos (apps de celular, integracoes de API) recusarem a conexao.',
  'self-signed:certificate':
    'Um certificado autoassinado tem o formato de um certificado, mas nao a garantia: ninguem ' +
    'externo verificou que o servidor e mesmo quem diz ser.',
  'self-signed:mitm':
    'Como qualquer pessoa pode gerar um certificado autoassinado dizendo ser o seu site, aceitar um ' +
    'deles torna impossivel distinguir o servidor legitimo de um atacante.',
  'san:certificate':
    'A lista SAN e o campo do certificado que define quais dominios ele cobre. Se o dominio ' +
    'acessado nao esta la, o navegador rejeita mesmo com o certificado valido.',
  'sha1:certificate':
    'Um certificado assinado com SHA-1 herda a fraqueza do algoritmo: como e possivel produzir ' +
    'colisoes, a assinatura deixa de ser prova confiavel.',
  'sha1:mitm':
    'A viabilidade de colisoes em SHA-1 abre caminho para forjar um certificado que o navegador ' +
    'aceitaria, permitindo a um atacante se passar pelo site.',

  // HSTS
  'hsts:mitm':
    'O HSTS elimina a janela de exposicao da primeira requisicao: o navegador nem chega a emitir o ' +
    'pedido em HTTP, entao nao ha o que interceptar.',
  'hsts:https': 'O HSTS so faz sentido em um site que ja funciona inteiramente em HTTPS.',
  'hsts:redirect-https':
    'Os dois resolvem o mesmo problema por angulos diferentes: o redirecionamento conserta a ' +
    'requisicao que ja saiu, o HSTS impede que ela saia. Juntos fecham a brecha por completo.',
  'preload:hsts':
    'A lista de preload estende o HSTS para a primeira visita: o dominio ja vem marcado dentro do ' +
    'navegador, antes de qualquer contato com o servidor.',

  // CSP / XSS
  'csp:xss':
    'O CSP e a defesa mais eficaz contra XSS: mesmo que um script malicioso seja injetado na pagina, ' +
    'o navegador se recusa a executa-lo por nao estar na lista de origens autorizadas.',
  'unsafe-inline:csp':
    "Autorizar 'unsafe-inline' desliga justamente o mecanismo que da valor ao CSP. A politica " +
    'continua existindo, mas para de bloquear o que importa.',
  'unsafe-inline:xss':
    'Um script injetado por XSS aparece como script inline. Permitir inline e permitir que o ataque ' +
    'funcione normalmente.',
  'nonce:csp':
    'O nonce e o que permite ter um CSP restritivo sem quebrar os scripts legitimos da propria ' +
    'aplicacao: cada um recebe uma marca valida.',
  'nonce:unsafe-inline':
    "Quando ha nonce na politica, navegadores modernos ignoram o 'unsafe-inline'. O nonce e o " +
    'substituto correto, e sua presenca neutraliza o risco nos navegadores atuais.',
  'csp:clickjacking':
    'Alem de barrar scripts, o CSP protege contra clickjacking pela diretiva frame-ancestors, que ' +
    'define quem pode embutir o site.',

  // Clickjacking
  'x-frame-options:clickjacking':
    'O X-Frame-Options impede que a pagina seja carregada dentro de um iframe, que e a condicao ' +
    'necessaria para o golpe de clickjacking.',
  'frame-ancestors:clickjacking':
    'O frame-ancestors bloqueia o embutimento da pagina e, ao contrario do cabecalho antigo, aceita ' +
    'uma lista de origens permitidas.',
  'frame-ancestors:x-frame-options':
    'O frame-ancestors e o mecanismo moderno e tem precedencia: quando os dois estao presentes, ' +
    'navegadores atuais obedecem ao frame-ancestors e ignoram o X-Frame-Options.',
  'frame-ancestors:csp': 'O frame-ancestors nao e um cabecalho proprio: e uma diretiva dentro do CSP.',
  'x-frame-options:frame-ancestors':
    'Sao frequentemente confundidos por resolverem o mesmo problema. A diferenca pratica: o ' +
    'X-Frame-Options e legado e so aceita DENY ou SAMEORIGIN; o frame-ancestors aceita lista de origens.',

  // Sniffing e vazamentos
  'x-content-type-options:mime-sniffing':
    'O valor nosniff desativa a adivinhacao de tipo, obrigando o navegador a respeitar o ' +
    'Content-Type declarado pelo servidor.',
  'mime-sniffing:xss':
    'Quando o navegador decide tratar como HTML um arquivo enviado como imagem, o conteudo passa a ' +
    'ser executado — transformando um upload comum em XSS.',
  'referrer-policy:xs-leaks':
    'Limitar o que vai no cabecalho Referer reduz a informacao que um site externo consegue deduzir ' +
    'sobre a navegacao do usuario.',
  'coop:xs-leaks':
    'O COOP corta a referencia entre a sua pagina e janelas de outra origem, fechando um dos canais ' +
    'usados para deduzir informacao entre sites.',
  'coep:coop':
    'O COEP complementa o COOP: juntos habilitam o isolamento de origem completo, que nenhum dos ' +
    'dois entrega sozinho.',
  'permissions-policy:xs-leaks':
    'Restringir sensores e recursos do dispositivo reduz os canais laterais que scripts de terceiros ' +
    'poderiam usar para deduzir informacao.',
};
