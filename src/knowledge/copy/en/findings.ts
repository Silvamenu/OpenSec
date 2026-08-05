import type { FindingId } from '@/knowledge/meta';
import type { FindingCopy } from '@/knowledge/types';

/**
 * English finding copy. Keyed identically to the pt-BR catalogue, so
 * `satisfies Record<FindingId, FindingCopy>` turns a missing translation into a
 * compile error rather than a blank space in the report.
 */
export const FINDINGS_EN = {
  /* ---------------------------------------------------------------- TLS -- */
  'tls.legacy.tls10': {
    title: 'Your site accepts TLS 1.0',
    what: 'The server still accepts connections using [[tls-1-0|TLS 1.0]], a protocol from 1999.',
    impact:
      'TLS 1.0 has known flaws that cannot be patched. Someone on the same network as your ' +
      'customer — public Wi-Fi, for instance — can force the connection down to this old version ' +
      'and then read or alter what travels over it, an attack called [[mitm|man-in-the-middle]]. ' +
      'TLS 1.0 is also prohibited by PCI-DSS, so accepting card payments with it enabled can put ' +
      'your company out of compliance.',
    howToFix:
      'Disable TLS 1.0 and 1.1 in your server configuration, leaving only TLS 1.2 and 1.3. If you ' +
      'use a CDN such as Cloudflare, this setting lives in their dashboard, not on your server.',
    docs: [
      { label: 'Mozilla — Server Side TLS', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS' },
      { label: 'RFC 8996 — Deprecating TLS 1.0 and 1.1', url: 'https://www.rfc-editor.org/rfc/rfc8996' },
    ],
  },
  'tls.legacy.tls11': {
    title: 'Your site accepts TLS 1.1',
    what: 'The server still accepts connections using TLS 1.1.',
    impact:
      'TLS 1.1 was formally deprecated in 2021 and receives no further fixes. Modern browsers ' +
      'already refuse it, so keeping it enabled helps no legitimate visitor — it only widens the ' +
      'attack surface.',
    howToFix: 'Leave only TLS 1.2 and TLS 1.3 enabled on the server or in your CDN dashboard.',
    docs: [
      { label: 'Mozilla — Server Side TLS', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS' },
    ],
  },
  'tls.modern.no-tls12': {
    title: 'Your site supports neither TLS 1.2 nor 1.3',
    what: 'We could not establish a connection using any modern version of the protocol.',
    impact:
      'Without [[tls-1-2|TLS 1.2]] or newer, current browsers refuse to open the site. In practice ' +
      'some of your visitors see an error page instead of your content.',
    howToFix:
      'Enable TLS 1.2 and TLS 1.3 on the server. On older machines this usually means upgrading ' +
      'the OpenSSL library as well.',
    docs: [{ label: 'Mozilla SSL Configuration Generator', url: 'https://ssl-config.mozilla.org/' }],
  },
  'tls.modern.no-tls13': {
    title: 'TLS 1.3 is not enabled',
    what: 'The server accepts TLS 1.2 but does not offer [[tls-1-3|TLS 1.3]].',
    impact:
      'This is not a security flaw: a well-configured TLS 1.2 is still secure. But TLS 1.3 is ' +
      'faster (fewer round trips to open a connection) and removes by design several insecure ' +
      'configurations that remain possible in 1.2.',
    howToFix: 'Enable TLS 1.3 on the server. It is usually one extra word in a config line.',
    docs: [
      { label: 'Cloudflare — What is TLS 1.3', url: 'https://www.cloudflare.com/learning/ssl/what-is-tls-1-3/' },
    ],
  },
  'tls.forward-secrecy.missing': {
    title: 'Connections lack forward secrecy',
    what: 'The negotiated cipher ({{cipher}}) does not provide [[forward-secrecy|forward secrecy]].',
    impact:
      'Without forward secrecy, anyone recording your encrypted traffic today can decrypt it later ' +
      'if they ever obtain the server private key. With forward secrecy each connection uses a ' +
      'temporary key, so past traffic stays protected even if the key leaks.',
    howToFix: 'Prefer ECDHE or DHE cipher suites in your server configuration.',
    docs: [
      { label: 'Mozilla — Server Side TLS', url: 'https://wiki.mozilla.org/Security/Server_Side_TLS' },
    ],
  },
  'tls.version.untested': {
    title: 'Some TLS versions could not be tested',
    what:
      'We could not test {{versions}} because the cryptographic library on this scanning server ' +
      'refuses to use those versions.',
    impact:
      'This does NOT mean your site is secure or insecure with respect to those versions — it ' +
      'means we never got to ask your server. We would rather say so than report a result we did ' +
      'not measure.',
    howToFix:
      'If you need that confirmation, specialised tools such as SSL Labs test legacy protocols ' +
      'with a client built for it.',
    docs: [{ label: 'Qualys SSL Labs', url: 'https://www.ssllabs.com/ssltest/' }],
  },

  /* -------------------------------------------------------- Certificate -- */
  'certificate.expired': {
    title: 'Certificate has expired',
    what: 'The [[certificate|certificate]] expired {{days}} day(s) ago.',
    impact:
      'Every browser shows a full-page red warning before letting a visitor through. In practice ' +
      'your site is down for most people, and those who click through learn to ignore security warnings.',
    howToFix:
      "Renew immediately. If you use Let's Encrypt, find out why automatic renewal failed — it is " +
      'usually a stopped certbot timer or a firewall rule.',
    docs: [{ label: "Let's Encrypt — Documentation", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.expiring-critical': {
    title: 'Certificate expires in under 15 days',
    what: 'The certificate expires in {{days}} day(s).',
    impact:
      'Once it expires, every visitor gets a security warning. This tends to become a weekend ' +
      'or middle-of-the-night incident.',
    howToFix: 'Renew now and confirm that automatic renewal is working.',
    docs: [{ label: "Let's Encrypt — Documentation", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.expiring-soon': {
    title: 'Certificate expires in under 30 days',
    what: 'The certificate expires in {{days}} day(s).',
    impact: 'There is still time, but it is worth confirming that automatic renewal is in place.',
    howToFix: 'Check your renewal schedule (certbot, acme.sh, or your hosting dashboard).',
    docs: [{ label: "Let's Encrypt — Documentation", url: 'https://letsencrypt.org/docs/' }],
  },
  'certificate.self-signed': {
    title: 'Self-signed certificate',
    what: 'The certificate was not issued by a recognised [[ca|certificate authority]].',
    impact:
      'A [[self-signed|self-signed certificate]] does encrypt the connection, but it proves ' +
      'nothing about who the server is. Because the browser cannot verify the issuer, it shows a ' +
      'severe warning — and an attacker could present their own certificate with nobody noticing.',
    howToFix: "Issue a free certificate with Let's Encrypt. It takes minutes and every browser trusts it.",
    docs: [{ label: "Let's Encrypt", url: 'https://letsencrypt.org/getting-started/' }],
  },
  'certificate.chain-incomplete': {
    title: 'Incomplete certificate chain',
    what: 'The server does not send every intermediate certificate in the [[certificate-chain|chain]].',
    impact:
      'Desktop browsers usually work around this on their own, so the problem goes unnoticed. But ' +
      'many mobile apps, mail clients and API integrations fail to connect. This is the classic ' +
      '"works in my browser, but the customer\'s app cannot connect" bug.',
    howToFix: 'Configure the server to send the full chain file (usually fullchain.pem, not cert.pem).',
    docs: [{ label: 'SSL Labs — Chain test', url: 'https://www.ssllabs.com/ssltest/' }],
  },
  'certificate.hostname-mismatch': {
    title: 'The certificate does not cover this domain',
    what: 'The domain {{domain}} does not appear in the certificate name list ([[san|SAN]]).',
    impact:
      'The browser rejects the connection with a security warning, because the certificate was ' +
      'issued for a different address. From the browser point of view this is indistinguishable ' +
      'from an attack.',
    howToFix:
      'Issue a certificate that lists this domain among its subject alternative names, or fix the ' +
      'server so it presents the right certificate for this host.',
    docs: [
      {
        label: 'MDN — TLS implementation guide',
        url: 'https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_Guides/TLS',
      },
    ],
  },
  'certificate.weak-signature': {
    title: 'Certificate signed with a weak algorithm',
    what: 'The signature uses {{algorithm}}.',
    impact:
      '[[sha1|SHA-1]] was broken in practice in 2017: it is feasible to produce two different ' +
      'documents sharing one signature. That opens the door to forging a certificate a browser ' +
      'would accept as yours.',
    howToFix: 'Re-issue the certificate requesting SHA-256. Every current CA does this by default.',
    docs: [{ label: 'Mozilla — CA policy', url: 'https://wiki.mozilla.org/CA' }],
  },
  'certificate.weak-key': {
    title: 'Cryptographic key too short',
    what: 'The RSA key is {{bits}} bits.',
    impact:
      'RSA keys below 2048 bits are considered breakable with current computing power. The ' +
      'encryption exists, but it does not deliver the protection it appears to.',
    howToFix: 'Generate a new key of 2048 bits or more (or a 256-bit EC key) and re-issue.',
    docs: [
      { label: 'NIST SP 800-57', url: 'https://csrc.nist.gov/publications/detail/sp/800-57-part-1/rev-5/final' },
    ],
  },
  'certificate.long-validity': {
    title: 'Certificate validity is very long',
    what: 'The certificate is valid for {{days}} days.',
    impact:
      'Long-lived certificates take longer to leave circulation once a key leaks. Since 2020 the ' +
      'limit browsers accept is 398 days.',
    howToFix: 'Use short-lived certificates with automatic renewal.',
    docs: [{ label: "Let's Encrypt", url: 'https://letsencrypt.org/docs/' }],
  },

  /* ------------------------------------------------------------ Headers -- */
  'headers.csp.missing': {
    title: 'Content Security Policy missing',
    what: 'Your application does not tell the browser which scripts are allowed to run.',
    impact:
      'Without a [[csp|Content Security Policy]], the browser executes any script that appears on ' +
      'the page — including one injected by an attacker. This significantly increases the risk of ' +
      '[[xss|XSS attacks]], where someone steals your customers\' login sessions or captures what ' +
      'they type into a payment form.',
    howToFix:
      'Add the Content-Security-Policy header to your server responses. Start restrictive and open ' +
      'up only what the site actually uses. To avoid breaking anything, you can begin with ' +
      'Content-Security-Policy-Report-Only, which reports without blocking.',
    docs: [
      {
        label: 'MDN — Content-Security-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy',
      },
      { label: 'CSP Evaluator (Google)', url: 'https://csp-evaluator.withgoogle.com/' },
    ],
  },
  'headers.csp.unsafe-inline': {
    title: "CSP allows inline scripts ('unsafe-inline')",
    what: "The policy includes [[unsafe-inline|'unsafe-inline']] for scripts.",
    impact:
      "'unsafe-inline' switches off precisely the protection CSP is meant to provide. With it, an " +
      'injected script runs normally — which is exactly the [[xss|XSS]] scenario CSP exists to ' +
      'prevent. In practice you have the policy without the protection.',
    howToFix:
      'Replace unsafe-inline with [[nonce|nonces]] or hashes. Each legitimate script gets a unique ' +
      'random value per request, and the browser only executes scripts carrying that value.',
    docs: [
      {
        label: 'MDN — CSP: script-src',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/script-src',
      },
    ],
  },
  'headers.csp.unsafe-inline-with-nonce': {
    title: "CSP has 'unsafe-inline' alongside a nonce",
    what: "The policy declares 'unsafe-inline' but also uses a [[nonce|nonce]] or hash.",
    impact:
      "Modern browsers IGNORE 'unsafe-inline' when a nonce or hash is present, so your real " +
      'protection holds. The risk is limited to older browsers, which honour unsafe-inline and ' +
      'lose the protection.',
    howToFix:
      "If you do not need to support old browsers, drop 'unsafe-inline' — it only confuses anyone " +
      'reading the policy.',
    docs: [
      {
        label: 'MDN — CSP: script-src',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/script-src',
      },
    ],
  },
  'headers.csp.unsafe-eval': {
    title: "CSP allows 'unsafe-eval'",
    what: 'The policy permits eval() and equivalent constructs.',
    impact:
      'eval() turns text into executable code. If any user-supplied text reaches it, that becomes ' +
      'code execution inside your page.',
    howToFix:
      'Remove unsafe-eval and adjust the libraries that depend on it. Many ship a CSP-compatible build.',
    docs: [
      {
        label: 'MDN — Content-Security-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy',
      },
    ],
  },
  'headers.csp.wildcard-source': {
    title: 'CSP accepts scripts from any origin',
    what: 'The policy allows the {{source}} origin for scripts.',
    impact:
      'Allowing "*", "http:" or "data:" means any server on the internet can supply code to your ' +
      'page. The policy exists, but it restricts nothing useful.',
    howToFix: 'List explicitly the domains your scripts come from.',
    docs: [{ label: 'CSP Evaluator (Google)', url: 'https://csp-evaluator.withgoogle.com/' }],
  },
  'headers.csp.no-default-src': {
    title: 'CSP has neither default-src nor script-src',
    what: 'The policy does not define a default origin for resources.',
    impact:
      'default-src is the safety net of CSP: it covers everything you did not list explicitly. ' +
      'Without it, resource types you did not mention are entirely unrestricted.',
    howToFix: "Add default-src 'self' as a baseline and open exceptions as needed.",
    docs: [
      {
        label: 'MDN — CSP: default-src',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/default-src',
      },
    ],
  },
  'headers.csp.no-frame-ancestors': {
    title: 'CSP has no frame-ancestors',
    what: 'The policy does not define who may embed your site in an iframe.',
    impact:
      'Without [[frame-ancestors|frame-ancestors]], your site can be loaded inside someone else\'s ' +
      'page and used in a [[clickjacking|clickjacking]] scam: the visitor thinks they are clicking ' +
      'one thing, but the click lands on your application underneath.',
    howToFix: "Add frame-ancestors 'none' — or 'self' if your own site uses iframes.",
    docs: [
      {
        label: 'MDN — CSP: frame-ancestors',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy/frame-ancestors',
      },
    ],
  },
  'headers.csp.report-only-only': {
    title: 'CSP is in report-only mode',
    what: 'Content-Security-Policy-Report-Only is present, but the enforcing header is not.',
    impact:
      'Report-only mode tells you about violations but blocks nothing. It is the right way to test ' +
      'a policy before enforcing it — as long as you do not stop here.',
    howToFix:
      'Once the reports are clean, publish the same policy under the Content-Security-Policy header ' +
      'so it actually takes effect.',
    docs: [
      {
        label: 'MDN — CSP-Report-Only',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Content-Security-Policy-Report-Only',
      },
    ],
  },
  'headers.hsts.missing': {
    title: 'HSTS missing',
    what: 'The site does not send the Strict-Transport-Security header.',
    impact:
      'Without [[hsts|HSTS]], the first visit from someone typing just "yoursite.com" starts over ' +
      'unencrypted HTTP. In that instant, someone on the same network can intercept and stop the ' +
      'connection from ever upgrading to HTTPS — an attack known as SSL stripping. HSTS tells the ' +
      'browser never to try plain HTTP on this domain again.',
    howToFix:
      'Add the header with at least a one-year lifetime. Confirm first that every subdomain works ' +
      'over HTTPS, because includeSubDomains applies to all of them.',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.hsts.short-max-age': {
    title: 'HSTS lifetime is far too short',
    what: 'max-age is set to {{maxAge}} seconds.',
    impact:
      'A short lifetime means the browser forgets the instruction quickly and the visitor is ' +
      'exposed again on their next visit. The protective effect is close to nil.',
    howToFix: 'Use max-age=31536000 (one year).',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.hsts.medium-max-age': {
    title: 'HSTS could last longer',
    what: 'max-age is {{maxAge}} seconds, below the recommended one year.',
    impact: 'The protection works but expires sooner than ideal for infrequent visitors.',
    howToFix: 'Raise it to max-age=31536000.',
    docs: [{ label: 'HSTS Preload', url: 'https://hstspreload.org/' }],
  },
  'headers.hsts.no-include-subdomains': {
    title: 'HSTS does not cover subdomains',
    what: 'The header omits the includeSubDomains directive.',
    impact:
      'Your subdomains still accept plain HTTP. An attacker can use a forgotten subdomain to plant ' +
      'cookies that affect the main domain.',
    howToFix:
      'Add includeSubDomains — but confirm first that ALL subdomains already work over HTTPS, ' +
      'since the directive applies to every one of them at once.',
    docs: [{ label: 'HSTS Preload', url: 'https://hstspreload.org/' }],
  },
  'headers.hsts.http-only': {
    title: 'HSTS sent only over plain HTTP',
    what: 'We found Strict-Transport-Security on the cleartext response but not on the HTTPS response.',
    impact:
      'Browsers IGNORE HSTS received over HTTP, precisely because an unencrypted connection could ' +
      'have been tampered with. In practice this header is protecting nobody.',
    howToFix: 'Send the header on your HTTPS responses.',
    docs: [
      {
        label: 'MDN — Strict-Transport-Security',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security',
      },
    ],
  },
  'headers.xfo.missing': {
    title: 'No clickjacking protection',
    what: 'Neither [[x-frame-options|X-Frame-Options]] nor CSP frame-ancestors is present.',
    impact:
      'Your site can be embedded in an invisible iframe over a scammer\'s page. The visitor sees a ' +
      'harmless button, clicks it, and the click actually triggers an action inside your ' +
      'application — changing a password, authorising a payment. That is [[clickjacking|clickjacking]].',
    howToFix: "Add X-Frame-Options: DENY, or frame-ancestors 'none' in your CSP (the modern mechanism).",
    docs: [
      {
        label: 'MDN — X-Frame-Options',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options',
      },
    ],
  },
  'headers.xfo.invalid': {
    title: 'X-Frame-Options has an invalid value',
    what: 'The value sent is "{{value}}".',
    impact:
      'Only DENY and SAMEORIGIN are accepted. ALLOW-FROM was removed from every browser, so a ' +
      'header using it protects nothing — while looking like it does.',
    howToFix: 'Use DENY or SAMEORIGIN. To allow specific domains, use CSP frame-ancestors.',
    docs: [
      {
        label: 'MDN — X-Frame-Options',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options',
      },
    ],
  },
  'headers.nosniff.missing': {
    title: 'X-Content-Type-Options missing',
    what: 'The site does not send [[x-content-type-options|X-Content-Type-Options: nosniff]].',
    impact:
      'Without this header the browser guesses a file type from its content instead of trusting ' +
      'what you declared — behaviour called [[mime-sniffing|MIME sniffing]]. A file uploaded as an ' +
      'image can end up executed as a script, turning into [[xss|XSS]].',
    howToFix: 'Add X-Content-Type-Options: nosniff. There are no known side effects.',
    docs: [
      {
        label: 'MDN — X-Content-Type-Options',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options',
      },
    ],
  },
  'headers.referrer-policy.missing': {
    title: 'Referrer-Policy missing',
    what: 'The site does not define a referrer policy.',
    impact:
      'When someone clicks an outbound link, the browser tells the destination which address they ' +
      'came from — full URL included. If your URLs carry order IDs, tokens or customer data, that ' +
      'leaks to third parties.',
    howToFix: 'Add [[referrer-policy|Referrer-Policy]]: strict-origin-when-cross-origin.',
    docs: [
      {
        label: 'MDN — Referrer-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy',
      },
    ],
  },
  'headers.referrer-policy.weak': {
    title: 'Referrer-Policy is permissive',
    what: 'The configured policy is "{{value}}".',
    impact: 'This value lets the full URL leak to external sites, including sensitive parameters.',
    howToFix: 'Switch to strict-origin-when-cross-origin.',
    docs: [
      {
        label: 'MDN — Referrer-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy',
      },
    ],
  },
  'headers.permissions-policy.missing': {
    title: 'Permissions-Policy missing',
    what: 'The site does not restrict access to device features.',
    impact:
      'Without [[permissions-policy|Permissions-Policy]], third-party scripts embedded in your ' +
      'page — including ads and widgets — can request camera, microphone and location on your ' +
      'site\'s behalf.',
    howToFix: 'Declare explicitly what your application uses and block the rest.',
    docs: [
      {
        label: 'MDN — Permissions-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Permissions-Policy',
      },
    ],
  },
  'headers.coop.missing': {
    title: 'Cross-Origin-Opener-Policy missing',
    what: 'The site does not isolate its browsing context.',
    impact:
      'Without [[coop|COOP]], a page opened from yours keeps a reference back to it, enabling ' +
      'certain cross-site leak attacks ([[xs-leaks|XS-Leaks]]).',
    howToFix: 'Add Cross-Origin-Opener-Policy: same-origin.',
    docs: [
      {
        label: 'MDN — Cross-Origin-Opener-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy',
      },
    ],
  },
  'headers.coep.missing': {
    title: 'Cross-Origin-Embedder-Policy missing',
    what: 'The site does not require explicit opt-in for cross-origin resources.',
    impact:
      'This is advanced hardening. Together with [[coop|COOP]] it enables full origin isolation. ' +
      'Its absence is not a problem for most brochure sites.',
    howToFix:
      'If your application needs isolation (for SharedArrayBuffer, for instance), add ' +
      'Cross-Origin-Embedder-Policy: require-corp. Careful: it can break external resources.',
    docs: [
      {
        label: 'MDN — Cross-Origin-Embedder-Policy',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy',
      },
    ],
  },
  'headers.disclosure.server-version': {
    title: 'Server version exposed',
    what: 'The Server header reports "{{value}}".',
    impact:
      'Not a vulnerability on its own. But publishing the exact version helps anyone scanning the ' +
      'internet for servers with known flaws: your site lands on their list automatically, with ' +
      'nobody having to probe it.',
    howToFix: 'Configure the server to omit the version (on nginx, server_tokens off).',
    docs: [
      { label: 'OWASP — Web Security Testing Guide', url: 'https://owasp.org/www-project-web-security-testing-guide/' },
    ],
  },
  'headers.disclosure.powered-by': {
    title: 'Technology exposed via X-Powered-By',
    what: 'The X-Powered-By header reports "{{value}}".',
    impact:
      'Reveals the technology and often the exact application version, helping to target automated ' +
      'attacks. It provides no benefit.',
    howToFix: 'Remove the header in your application or reverse-proxy configuration.',
    docs: [{ label: 'OWASP — Secure Headers', url: 'https://owasp.org/www-project-secure-headers/' }],
  },
  'headers.redirect.missing': {
    title: 'The site does not redirect HTTP to HTTPS',
    what: 'Visiting the unencrypted version does not send the visitor to the secure one.',
    impact:
      'Anyone typing the address without "https://" keeps browsing in cleartext. Everything they ' +
      'type — password, card details, contact message — travels readable to anyone on the same ' +
      'network. This is the classic public Wi-Fi [[mitm|interception]] scenario.',
    howToFix:
      'Configure a [[redirect-https|permanent (301) redirect]] from all HTTP traffic to HTTPS, then ' +
      'add [[hsts|HSTS]] so the browser stops trying plain HTTP on later visits.',
    docs: [
      { label: 'MDN — HTTP redirects', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections' },
    ],
  },
  'headers.redirect.temporary': {
    title: 'HTTP to HTTPS redirect is temporary',
    what: 'The redirect uses status {{status}} instead of 301 or 308.',
    impact:
      'It works, but the browser does not memorise the instruction and re-requests over HTTP every ' +
      'time. Each visit carries a small window of exposure.',
    howToFix: 'Switch to 301 (permanent) and add HSTS.',
    docs: [
      { label: 'MDN — HTTP redirects', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Redirections' },
    ],
  },

  /* -------------------------------------------------------------- General -- */
  'notice.cdn.detected': {
    title: 'This domain uses a CDN',
    what: 'We detected {{provider}} in front of your server.',
    impact:
      'Important for reading this report: the TLS configuration, headers and location we show ' +
      'describe THE CDN EDGE, not your company server. If an item appears as a problem, the fix is ' +
      'probably in the CDN dashboard rather than on your server.',
    howToFix: 'Adjust the flagged settings directly in your CDN provider dashboard.',
    docs: [],
  },
  'notice.waf.blocked': {
    title: 'The server blocked part of the analysis',
    what: 'We received status {{status}}, typical of a web application firewall or bot protection.',
    impact:
      'This does NOT mean your site is insecure. It means we could not evaluate that part. The ' +
      'affected categories are excluded from the score rather than penalised.',
    howToFix:
      'If you want a complete report, you can temporarily allow the OpenSec User-Agent in your ' +
      'firewall rules.',
    docs: [],
  },
} satisfies Record<FindingId, FindingCopy>;
