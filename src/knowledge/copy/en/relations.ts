/** English explanation for each concept-graph edge. Keys mirror RELATIONS exactly. */
export const RELATIONS_EN: Record<string, string> = {
  // HTTPS / TLS
  'https:tls': 'HTTPS is not a separate protocol: it is HTTP carried inside a TLS tunnel.',
  'https:mitm':
    'By encrypting all traffic, HTTPS stops anyone in the middle from reading or altering the ' +
    'content — which is exactly the goal of a man-in-the-middle attack.',
  'tls:certificate':
    'TLS uses the certificate to prove the server identity. Without a valid certificate the tunnel ' +
    'exists, but there is no guarantee about who you are talking to.',
  'tls-1-0:mitm':
    'TLS 1.0 has design flaws (BEAST, POODLE) letting an attacker positioned in the middle decrypt ' +
    'part of the traffic. Accepting it opens a door that modern versions close.',
  'tls-1-0:tls':
    'Keeping TLS 1.0 enabled weakens the whole TLS configuration: an attacker can force the ' +
    'negotiation down to the weakest version the server accepts.',
  'tls-1-2:tls-1-0': 'TLS 1.2 supersedes 1.0, fixing the structural flaws that had no patch.',
  'tls-1-3:tls-1-2':
    'TLS 1.3 supersedes 1.2 by removing every weak algorithm from the protocol and cutting the ' +
    'handshake from two round trips to one.',
  'tls-1-3:forward-secrecy':
    'Every TLS 1.3 cipher provides forward secrecy by requirement — there is no way to configure ' +
    'TLS 1.3 without it.',
  'forward-secrecy:mitm':
    'With forward secrecy, recording traffic today and obtaining the server key later is not enough ' +
    'to decrypt it: each session used a temporary key that was already discarded.',
  'redirect-https:https':
    'The redirect ensures that someone who typed the address without "https://" ends up on the ' +
    'encrypted version instead of continuing in cleartext.',
  'redirect-https:mitm':
    'Without the redirect the connection stays on HTTP, and everything the visitor types travels ' +
    'readable to anyone on the same network.',

  // Certificates
  'certificate:ca':
    'A certificate only has value because a certificate authority browsers trust signed it. That ' +
    'signature is what stops anyone forging yours.',
  'certificate-chain:ca':
    'The chain is the path linking your site certificate up to the CA root. The browser must walk ' +
    'that entire path in order to trust it.',
  'certificate-chain:certificate':
    'Sending only the site certificate, without the chain intermediates, makes stricter clients ' +
    '(mobile apps, API integrations) refuse the connection.',
  'self-signed:certificate':
    'A self-signed certificate has the shape of a certificate but not the guarantee: nobody external ' +
    'verified the server is who it claims.',
  'self-signed:mitm':
    'Since anyone can generate a self-signed certificate claiming to be your site, accepting one ' +
    'makes the legitimate server indistinguishable from an attacker.',
  'san:certificate':
    'The SAN list is the certificate field defining which domains it covers. If the visited domain ' +
    'is not there, the browser rejects it even with an otherwise valid certificate.',
  'sha1:certificate':
    'A certificate signed with SHA-1 inherits the weakness of the algorithm: because collisions are ' +
    'producible, the signature stops being reliable proof.',
  'sha1:mitm':
    'The feasibility of SHA-1 collisions opens the way to forging a certificate the browser would ' +
    'accept, letting an attacker impersonate the site.',

  // HSTS
  'hsts:mitm':
    'HSTS removes the first-request exposure window: the browser never issues the HTTP request at ' +
    'all, so there is nothing to intercept.',
  'hsts:https': 'HSTS only makes sense on a site already running entirely over HTTPS.',
  'hsts:redirect-https':
    'Both solve the same problem from different angles: the redirect fixes the request that already ' +
    'went out, HSTS prevents it going out at all. Together they close the gap completely.',
  'preload:hsts':
    'The preload list extends HSTS to the very first visit: the domain ships pre-marked inside the ' +
    'browser, before any contact with the server.',

  // CSP / XSS
  'csp:xss':
    'CSP is the most effective defence against XSS: even if a malicious script is injected into the ' +
    'page, the browser refuses to run it because it is not on the allowed-origin list.',
  'unsafe-inline:csp':
    "Allowing 'unsafe-inline' switches off precisely the mechanism that gives CSP its value. The " +
    'policy still exists but stops blocking what matters.',
  'unsafe-inline:xss':
    'A script injected via XSS appears as an inline script. Allowing inline is allowing the attack ' +
    'to work normally.',
  'nonce:csp':
    "The nonce is what makes a restrictive CSP possible without breaking the application's own " +
    'legitimate scripts: each one carries a valid mark.',
  'nonce:unsafe-inline':
    "When a nonce is in the policy, modern browsers ignore 'unsafe-inline'. The nonce is the correct " +
    'replacement, and its presence neutralises the risk on current browsers.',
  'csp:clickjacking':
    'Besides blocking scripts, CSP protects against clickjacking through the frame-ancestors ' +
    'directive, which defines who may embed the site.',

  // Clickjacking
  'x-frame-options:clickjacking':
    'X-Frame-Options prevents the page being loaded inside an iframe, which is the necessary ' +
    'condition for a clickjacking scam.',
  'frame-ancestors:clickjacking':
    'frame-ancestors blocks embedding and, unlike the legacy header, accepts a list of permitted origins.',
  'frame-ancestors:x-frame-options':
    'frame-ancestors is the modern mechanism and takes precedence: when both are present, current ' +
    'browsers obey frame-ancestors and ignore X-Frame-Options.',
  'frame-ancestors:csp': 'frame-ancestors is not a header of its own: it is a directive inside CSP.',
  'x-frame-options:frame-ancestors':
    'They are often confused because they solve the same problem. The practical difference: ' +
    'X-Frame-Options is legacy and only accepts DENY or SAMEORIGIN; frame-ancestors accepts an origin list.',

  // Sniffing and leaks
  'x-content-type-options:mime-sniffing':
    'The nosniff value disables type guessing, forcing the browser to respect the Content-Type the ' +
    'server declared.',
  'mime-sniffing:xss':
    'When the browser decides to treat a file uploaded as an image as HTML, the content gets ' +
    'executed — turning an ordinary upload into XSS.',
  'referrer-policy:xs-leaks':
    'Limiting what goes in the Referer header reduces the information an external site can infer ' +
    "about the user's browsing.",
  'coop:xs-leaks':
    'COOP cuts the reference between your page and windows of another origin, closing one of the ' +
    'channels used to infer information across sites.',
  'coep:coop':
    'COEP complements COOP: together they enable the full origin isolation that neither delivers alone.',
  'permissions-policy:xs-leaks':
    'Restricting device sensors and features reduces the side channels third-party scripts could ' +
    'use to infer information.',
};
