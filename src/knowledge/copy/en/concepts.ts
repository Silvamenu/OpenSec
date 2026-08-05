import type { ConceptId } from '@/knowledge/concepts';
import type { ConceptCopy } from '@/knowledge/types';

const MDN = 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers';

/** English glossary. Same keys as the pt-BR catalogue — enforced by `satisfies`. */
export const CONCEPTS_EN = {
  https: {
    term: 'HTTPS',
    aliases: ['SSL', 'secure connection', 'padlock'],
    short:
      'The encrypted version of HTTP. It is what stops anyone in between from reading or altering ' +
      'what travels between browser and server.',
    full:
      'HTTPS is HTTP running inside an encrypted tunnel built by [[tls|TLS]]. It delivers three ' +
      'guarantees: confidentiality (nobody reads), integrity (nobody alters unnoticed) and ' +
      'authenticity (you are talking to who you think, proven by the [[certificate|certificate]]).\n\n' +
      'The browser padlock only means the tunnel exists and the certificate is valid. It says ' +
      'nothing about the company being trustworthy — scam sites use HTTPS too.',
    example: 'https://company.com',
    resources: [
      { kind: 'article', url: 'https://developer.mozilla.org/en-US/docs/Glossary/HTTPS', label: 'MDN — HTTPS' },
      { kind: 'video', url: 'https://www.youtube.com/watch?v=0TLDCcSMbHo', label: 'How HTTPS works' },
    ],
  },
  tls: {
    term: 'TLS',
    aliases: ['Transport Layer Security', 'SSL'],
    short: 'The encryption protocol underpinning HTTPS. Successor to the old SSL.',
    full:
      'TLS negotiates, at the start of each connection, which protocol version and which algorithms ' +
      'will be used. That opening handshake is where much can go wrong: if the server still accepts ' +
      'old versions, an attacker can force the connection down to the weakest available.\n\n' +
      'Versions in use today: [[tls-1-2|TLS 1.2]] (secure when well configured) and ' +
      '[[tls-1-3|TLS 1.3]] (faster and secure by default). Versions 1.0 and 1.1 are formally deprecated.',
    resources: [
      { kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8446', label: 'RFC 8446 — TLS 1.3' },
      { kind: 'article', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS', label: 'Mozilla — Server Side TLS' },
    ],
  },
  'tls-1-0': {
    term: 'TLS 1.0',
    aliases: ['TLSv1'],
    short: 'The 1999 version of TLS, with known flaws that cannot be patched.',
    full:
      'TLS 1.0 is vulnerable to attacks such as BEAST and POODLE, which exploit flaws in the ' +
      'protocol design itself — no patch fixes them. It was deprecated by RFC 8996 in 2021 and is ' +
      'prohibited by PCI-DSS for card processing.\n\n' +
      'Keeping TLS 1.0 enabled benefits no modern visitor: every current browser already uses newer ' +
      'versions. It only lets an attacker force the connection to downgrade.',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8996', label: 'RFC 8996' }],
  },
  'tls-1-2': {
    term: 'TLS 1.2',
    aliases: ['TLSv1.2'],
    short: 'The 2008 version, still considered secure when configured correctly.',
    full:
      'TLS 1.2 is today the acceptable minimum. It allows both secure and insecure configurations, ' +
      'so quality depends on which ciphers the server accepts — in particular whether it offers ' +
      '[[forward-secrecy|forward secrecy]].',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc5246', label: 'RFC 5246' }],
  },
  'tls-1-3': {
    term: 'TLS 1.3',
    aliases: ['TLSv1.3'],
    short: 'The newest version: faster and secure by default.',
    full:
      'TLS 1.3 removed every algorithm considered weak, so there is no "badly configured TLS 1.3" ' +
      'in the way there is for 1.2. It also cut the handshake from two round trips to one, making ' +
      'connections noticeably faster. All its ciphers provide [[forward-secrecy|forward secrecy]] ' +
      'by requirement.',
    resources: [{ kind: 'spec', url: 'https://www.rfc-editor.org/rfc/rfc8446', label: 'RFC 8446' }],
  },
  'forward-secrecy': {
    term: 'Forward secrecy',
    aliases: ['PFS', 'perfect forward secrecy'],
    short:
      'A property where each connection uses a temporary key, so past traffic stays protected even ' +
      'if the server key leaks later.',
    full:
      'Without forward secrecy, all traffic is protected by the same long-term private key. Anyone ' +
      'recording encrypted connections today who obtains that key in two years can decrypt ' +
      'everything retroactively.\n\n' +
      'With forward secrecy, each session negotiates an ephemeral key that is discarded afterwards. ' +
      'Leaking the server key compromises future connections but not past ones. Ciphers providing ' +
      'this begin with ECDHE or DHE.',
    resources: [
      { kind: 'article', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS', label: 'Mozilla — Server Side TLS' },
    ],
  },
  mitm: {
    term: 'Man-in-the-middle',
    aliases: ['MITM', 'interception'],
    short: 'An attack where someone sits between visitor and server, able to read and alter what passes.',
    full:
      'The typical scenario is public Wi-Fi: the attacker controls the router and intercepts ' +
      'connections. Without encryption they read passwords and card details in plaintext. With ' +
      'badly configured encryption they can force the connection onto a weak [[tls|TLS]] version ' +
      'and achieve the same.\n\n' +
      'The main defences are: [[https|HTTPS]] everywhere, a ' +
      '[[redirect-https|HTTP to HTTPS redirect]], [[hsts|HSTS]] so the browser never tries plain ' +
      'HTTP, and a valid [[certificate|certificate]] from a trusted [[ca|CA]].',
    resources: [
      {
        kind: 'article',
        url: 'https://owasp.org/www-community/attacks/Manipulator-in-the-middle_attack',
        label: 'OWASP — MITM',
      },
    ],
  },
  'redirect-https': {
    term: 'HTTP → HTTPS redirect',
    aliases: ['301 redirect', 'force HTTPS'],
    short: 'Configuration that automatically sends HTTP visitors to the encrypted version.',
    full:
      'Almost nobody types "https://" when visiting a site. Without a redirect, that first request ' +
      'travels in cleartext and can be intercepted.\n\n' +
      'Use status 301 (permanent), not 302: browsers memorise 301, not 302. Even so, the redirect ' +
      'alone leaves a window — the first request still goes out over HTTP. That is why it is ' +
      'complemented by [[hsts|HSTS]].',
    example: 'return 301 https://$host$request_uri;',
    resources: [
      { kind: 'article', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections', label: 'MDN — Redirects' },
    ],
  },
  certificate: {
    term: 'Digital certificate',
    aliases: ['SSL certificate', 'TLS certificate'],
    short: 'An electronic document proving that a server really belongs to the domain it claims.',
    full:
      'A certificate binds a domain to a cryptographic key, and that binding is signed by a ' +
      '[[ca|certificate authority]] browsers trust. It is what stops someone impersonating your site.\n\n' +
      'The parts that usually fail: expired validity, domain missing from the name list ' +
      '([[san|SAN]]), [[certificate-chain|incomplete chain]], and a weak signature algorithm such ' +
      'as [[sha1|SHA-1]].',
    resources: [{ kind: 'article', url: 'https://letsencrypt.org/how-it-works/', label: "Let's Encrypt" }],
  },
  'certificate-chain': {
    term: 'Certificate chain',
    aliases: ['chain', 'intermediate certificates', 'fullchain'],
    short: 'The sequence of certificates linking your site to a root authority the browser trusts.',
    full:
      'Root authorities do not sign site certificates directly: they sign intermediates, which sign ' +
      'the leaves. The browser must be able to walk that whole path.\n\n' +
      'The classic mistake is a server sending only the site certificate without the intermediates. ' +
      'Desktop browsers often fetch the missing pieces themselves and the problem goes unnoticed — ' +
      'but mobile apps and API clients fail. Always configure fullchain.pem, not cert.pem.',
    resources: [{ kind: 'article', url: 'https://www.ssllabs.com/ssltest/', label: 'SSL Labs' }],
  },
  ca: {
    term: 'Certificate Authority',
    aliases: ['CA'],
    short: 'An organisation browsers trust to issue certificates.',
    full:
      'A CA verifies that whoever requests a certificate actually controls the domain, then signs ' +
      'the [[certificate|certificate]]. Browsers and operating systems ship with a built-in list of ' +
      "trusted CAs.\n\nLet's Encrypt made this process free and automatic, which removed cost as an " +
      'excuse for not using HTTPS.',
    resources: [{ kind: 'article', url: 'https://letsencrypt.org/', label: "Let's Encrypt" }],
  },
  'self-signed': {
    term: 'Self-signed certificate',
    aliases: ['self signed'],
    short: 'A certificate issued by the server itself, without validation by an external authority.',
    full:
      'A self-signed certificate encrypts the connection normally, but proves nothing about the ' +
      "server's identity — anyone can generate one claiming to be your site.\n\n" +
      'That is why the browser shows a severe warning. It should not be used in production; for ' +
      'internal development it is fine.',
    resources: [],
  },
  san: {
    term: 'SAN (Subject Alternative Name)',
    aliases: ['alternative names'],
    short: 'The list of domains a certificate covers.',
    full:
      'One certificate can cover several domains, and the SAN list is the field defining which. If ' +
      'the visited domain is not on that list, the browser rejects the connection — even if the ' +
      'certificate is otherwise valid and issued by a trusted CA.\n\n' +
      'Wildcards such as *.company.com cover exactly one level: they match shop.company.com but not ' +
      'a.b.company.com.',
    resources: [],
  },
  sha1: {
    term: 'SHA-1',
    aliases: ['weak hash algorithm'],
    short: 'A hash algorithm considered broken since 2017.',
    full:
      'In 2017 Google researchers produced two different files sharing one SHA-1 hash — a practical ' +
      'collision. For certificates, that means forging a [[certificate|certificate]] a browser would ' +
      'accept as legitimate is theoretically feasible.\n\n' +
      'Current certificates must use SHA-256 or better.',
    resources: [{ kind: 'article', url: 'https://shattered.io/', label: 'SHAttered — the SHA-1 collision' }],
  },
  hsts: {
    term: 'HSTS',
    aliases: ['Strict-Transport-Security', 'HTTP Strict Transport Security'],
    short: 'A header telling the browser never to reach that domain without encryption again.',
    full:
      'A [[redirect-https|HTTPS redirect]] solves almost everything but leaves a gap: the first ' +
      'request still goes out over HTTP and can be intercepted before reaching the redirect. That ' +
      'is the SSL stripping attack.\n\n' +
      'HSTS closes that gap. After one successful visit, the browser converts any HTTP attempt to ' +
      'HTTPS internally, without ever issuing the insecure request.\n\n' +
      'Be careful with includeSubDomains: it applies to ALL subdomains at once. If any lacks HTTPS, ' +
      'it goes offline.',
    example: 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
    resources: [
      { kind: 'article', url: `${MDN}/Strict-Transport-Security`, label: 'MDN — HSTS' },
      { kind: 'article', url: 'https://hstspreload.org/', label: 'HSTS Preload' },
    ],
  },
  preload: {
    term: 'HSTS Preload',
    aliases: ['preload list'],
    short: 'A list built into browsers of domains reachable only over HTTPS.',
    full:
      'Ordinary [[hsts|HSTS]] only protects from the second visit onwards — the first can still be ' +
      'intercepted. The preload list fixes that: enrolled domains ship pre-marked inside the browser ' +
      'itself, so even the first visit never uses HTTP.\n\n' +
      'Enrolment is effectively irreversible in the short term: removal takes months. Only enrol ' +
      'when you are certain the domain and all its subdomains will stay on HTTPS permanently.',
    resources: [{ kind: 'article', url: 'https://hstspreload.org/', label: 'hstspreload.org' }],
  },
  csp: {
    term: 'Content Security Policy',
    aliases: ['CSP'],
    short:
      'A header declaring to the browser which origins may supply scripts, styles and other resources.',
    full:
      'Without CSP, the browser runs any script appearing in the HTML — including one injected by an ' +
      'attacker. CSP inverts that: instead of allowing everything, it states what is acceptable and ' +
      'the browser blocks the rest.\n\n' +
      'It is the most effective defence against [[xss|XSS]], but only when well configured. Two ' +
      'common mistakes nullify it: including [[unsafe-inline|unsafe-inline]] and allowing wildcard ' +
      'origins.\n\n' +
      'Because a restrictive policy can break a site, the recommended practice is to start with the ' +
      'Content-Security-Policy-Report-Only header, which only reports violations, and enforce afterwards.',
    example: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'",
    resources: [
      { kind: 'article', url: `${MDN}/Content-Security-Policy`, label: 'MDN — CSP' },
      { kind: 'article', url: 'https://csp-evaluator.withgoogle.com/', label: 'CSP Evaluator (Google)' },
    ],
  },
  'unsafe-inline': {
    term: "'unsafe-inline'",
    aliases: ['inline scripts'],
    short: 'A CSP value allowing scripts written directly in the HTML — which cancels much of the protection.',
    full:
      'A script injected in an [[xss|XSS]] attack looks exactly like an inline script. So allowing ' +
      "'unsafe-inline' authorises precisely what [[csp|CSP]] was supposed to block.\n\n" +
      'The correct alternative is [[nonce|nonces]] or hashes: each legitimate script carries a mark ' +
      'the attacker cannot guess.\n\n' +
      "One important detail: when a nonce is present, modern browsers IGNORE 'unsafe-inline'. In " +
      'that case the real protection holds and the risk is limited to older browsers.',
    resources: [{ kind: 'article', url: `${MDN}/Content-Security-Policy/script-src`, label: 'MDN — script-src' }],
  },
  nonce: {
    term: 'Nonce',
    aliases: ['number used once'],
    short: 'A random value, generated per request, marking which scripts are legitimate.',
    full:
      'The server generates a fresh random value on every page load, places it in the [[csp|CSP]] ' +
      'and in the nonce attribute of each legitimate script. The browser only executes scripts whose ' +
      'mark matches.\n\n' +
      'Because the value changes per request, an attacker injecting a script cannot guess the ' +
      'current mark. It is the correct replacement for [[unsafe-inline|unsafe-inline]].\n\n' +
      'Critical requirement: the nonce must be cryptographically random and different on every ' +
      'request. A fixed value protects nothing.',
    example: "Content-Security-Policy: script-src 'nonce-r4nd0m'",
    resources: [{ kind: 'article', url: `${MDN}/Content-Security-Policy/script-src`, label: 'MDN — script-src' }],
  },
  xss: {
    term: 'XSS (Cross-Site Scripting)',
    aliases: ['cross-site scripting', 'script injection'],
    short: 'An attack where malicious code is injected into a page and runs in visitors\' browsers.',
    full:
      'If your application displays something a user typed without handling the content — a comment, ' +
      'a name, a search box — someone can type code instead of text. That code then runs in the ' +
      'browser of everyone who views the page.\n\n' +
      'Practical impact: login session theft (the attacker signs in as your customer), capture of ' +
      'what is typed into payment forms, and alteration of displayed content.\n\n' +
      'The defence has two layers: correctly handling all user input in the application, and using ' +
      '[[csp|CSP]] as a safety net for when the first layer fails.',
    resources: [{ kind: 'article', url: 'https://owasp.org/www-community/attacks/xss/', label: 'OWASP — XSS' }],
  },
  clickjacking: {
    term: 'Clickjacking',
    aliases: ['UI redressing'],
    short:
      'A scam where your site is loaded invisibly over another page, making visitors click without ' +
      'knowing where.',
    full:
      "The attacker builds their own page and loads your site inside it in a transparent iframe. The " +
      'visitor sees an attractive button — "click to win" — and clicks. The click passes through and ' +
      'triggers a real button inside your application: authorising a payment, changing a setting, ' +
      'confirming a deletion.\n\n' +
      "Because the victim's session is active, the action runs with their permission. The defence is " +
      'to forbid embedding, via [[frame-ancestors|frame-ancestors]] or ' +
      '[[x-frame-options|X-Frame-Options]].',
    resources: [
      { kind: 'article', url: 'https://owasp.org/www-community/attacks/Clickjacking', label: 'OWASP — Clickjacking' },
    ],
  },
  'x-frame-options': {
    term: 'X-Frame-Options',
    aliases: ['XFO'],
    short: 'A legacy header preventing the site from being loaded inside an iframe.',
    full:
      'It accepts only two useful values: DENY (nobody may embed) and SAMEORIGIN (only the site ' +
      'itself). ALLOW-FROM once existed but was removed from every browser — using it today is ' +
      'equivalent to having no protection.\n\n' +
      'It was superseded by CSP [[frame-ancestors|frame-ancestors]], which is more flexible. In ' +
      'practice, keeping both is the most compatible approach.',
    example: 'X-Frame-Options: DENY',
    resources: [{ kind: 'article', url: `${MDN}/X-Frame-Options`, label: 'MDN — X-Frame-Options' }],
  },
  'frame-ancestors': {
    term: 'frame-ancestors',
    aliases: ['CSP frame-ancestors'],
    short: 'A CSP directive defining who may embed your site in an iframe.',
    full:
      'It is the modern [[clickjacking|clickjacking]] defence and supersedes ' +
      '[[x-frame-options|X-Frame-Options]]. When both are present, current browsers obey ' +
      'frame-ancestors and ignore X-Frame-Options.\n\n' +
      'Unlike the legacy header, it accepts a list of allowed origins, which solves the case of ' +
      'partners who need to embed your content.',
    example: "Content-Security-Policy: frame-ancestors 'none'",
    resources: [
      { kind: 'article', url: `${MDN}/Content-Security-Policy/frame-ancestors`, label: 'MDN — frame-ancestors' },
    ],
  },
  'mime-sniffing': {
    term: 'MIME sniffing',
    aliases: ['content sniffing'],
    short: 'Browser behaviour of guessing a file type instead of trusting the declared one.',
    full:
      'Historically many servers declared wrong types, so browsers began inspecting content and ' +
      'deciding for themselves. That becomes a security problem when a user-uploaded file is ' +
      'interpreted as something other than expected.\n\n' +
      'Concrete example: a file uploaded as a profile picture that actually contains HTML. If the ' +
      'browser decides to treat it as HTML, the code executes — becoming [[xss|XSS]].\n\n' +
      'The [[x-content-type-options|X-Content-Type-Options: nosniff]] header disables this behaviour.',
    resources: [{ kind: 'article', url: `${MDN}/X-Content-Type-Options`, label: 'MDN — nosniff' }],
  },
  'x-content-type-options': {
    term: 'X-Content-Type-Options',
    aliases: ['nosniff'],
    short: 'A header telling the browser to respect the declared type rather than guessing.',
    full:
      'It has a single valid value: nosniff. It disables [[mime-sniffing|MIME sniffing]], making the ' +
      'browser trust the Content-Type you declared.\n\n' +
      'It is one of the cheapest headers to add: one line, no known side effects, provided your ' +
      'application declares types correctly.',
    example: 'X-Content-Type-Options: nosniff',
    resources: [{ kind: 'article', url: `${MDN}/X-Content-Type-Options`, label: 'MDN' }],
  },
  'referrer-policy': {
    term: 'Referrer-Policy',
    aliases: ['referrer policy'],
    short: 'A header controlling how much about the current page is sent when clicking an external link.',
    full:
      'By default, clicking a link to another site tells the destination which URL the person came ' +
      'from — complete, with parameters. If your URLs carry order numbers, password-reset tokens or ' +
      'customer identifiers, that data leaks to third parties, including analytics and ad services.\n\n' +
      'The recommended value is strict-origin-when-cross-origin: it sends the full URL within your ' +
      'own site, but only the domain when the destination is external.',
    example: 'Referrer-Policy: strict-origin-when-cross-origin',
    resources: [{ kind: 'article', url: `${MDN}/Referrer-Policy`, label: 'MDN — Referrer-Policy' }],
  },
  'permissions-policy': {
    term: 'Permissions-Policy',
    aliases: ['Feature-Policy'],
    short: 'A header declaring which device features the page may use.',
    full:
      'It controls access to camera, microphone, location, gyroscope and other features — not only ' +
      'for your code, but for every third-party script embedded in the page.\n\n' +
      'This matters because widgets, ads and analytics run with the same permissions as your site. ' +
      'Declaring explicitly what your application uses and blocking the rest limits what those third ' +
      'parties can request on your behalf.',
    example: 'Permissions-Policy: camera=(), microphone=(), geolocation=()',
    resources: [{ kind: 'article', url: `${MDN}/Permissions-Policy`, label: 'MDN — Permissions-Policy' }],
  },
  coop: {
    term: 'Cross-Origin-Opener-Policy',
    aliases: ['COOP'],
    short: 'A header isolating your page from other windows opened from it.',
    full:
      'When your page opens another window, the two keep a mutual reference allowing some ' +
      'interaction. That can be exploited in cross-site leak attacks ([[xs-leaks|XS-Leaks]]).\n\n' +
      'With Cross-Origin-Opener-Policy: same-origin, that reference is cut when the other page is a ' +
      'different origin. Together with [[coep|COEP]] it enables full origin isolation.',
    example: 'Cross-Origin-Opener-Policy: same-origin',
    resources: [{ kind: 'article', url: `${MDN}/Cross-Origin-Opener-Policy`, label: 'MDN — COOP' }],
  },
  coep: {
    term: 'Cross-Origin-Embedder-Policy',
    aliases: ['COEP'],
    short: 'A header requiring explicit opt-in to load cross-origin resources.',
    full:
      'With COEP enabled, every external resource — image, font, script — must explicitly declare ' +
      'that it accepts being loaded by your site. This is advanced hardening.\n\n' +
      'Together with [[coop|COOP]] it enables the origin isolation required for features such as ' +
      'SharedArrayBuffer. Careful: enabling it unprepared breaks external resources that do not send ' +
      'the expected opt-in.',
    resources: [{ kind: 'article', url: `${MDN}/Cross-Origin-Embedder-Policy`, label: 'MDN — COEP' }],
  },
  'xs-leaks': {
    term: 'XS-Leaks',
    aliases: ['cross-site leaks'],
    short: 'A family of attacks inferring information about a user by observing cross-site side effects.',
    full:
      'Rather than stealing data directly, an XS-Leak observes indirect details — how long a request ' +
      'took, whether a page loaded or errored, how many frames it opened — and infers information ' +
      'from that. For example: discovering whether the victim is logged into a given service, or ' +
      'whether a search returns zero or many results.\n\n' +
      'The defences are the isolation headers: [[coop|COOP]], [[coep|COEP]] and ' +
      '[[referrer-policy|Referrer-Policy]].',
    resources: [{ kind: 'article', url: 'https://xsleaks.dev/', label: 'XS-Leaks Wiki' }],
  },
} satisfies Record<ConceptId, ConceptCopy>;
