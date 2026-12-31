/**
 * Zero-Leak Local JWT Decoder, Security Hygiene Auditor & Web Crypto HS256/384/512 + RS256/ES256 Verifier.
 */

export interface JwtSecurityFinding {
  severity: 'ok' | 'warn' | 'danger';
  title: string;
  detail: string;
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signatureB64Url: string;
  signingInput: string;
  rawParts: [string, string, string];
  findings: JwtSecurityFinding[];
  isExpired: boolean;
  expiresAt?: string;
  issuedAt?: string;
}

export function base64UrlToBytes(b64u: string): Uint8Array {
  const padded = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64u.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeJwtLocal(rawToken: string, nowSec = Math.floor(Date.now() / 1000)): DecodedJwt {
  const token = rawToken.trim().replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('A valid JWT must have exactly 3 dot-separated segments (header.payload.signature).');
  }

  const decoder = new TextDecoder();
  const header = JSON.parse(decoder.decode(base64UrlToBytes(parts[0]))) as Record<string, unknown>;
  const payload = JSON.parse(decoder.decode(base64UrlToBytes(parts[1]))) as Record<string, unknown>;

  const findings: JwtSecurityFinding[] = [];
  const alg = String(header.alg || '').toUpperCase();

  if (!alg || alg === 'NONE') {
    findings.push({
      severity: 'danger',
      title: 'Critical: alg="none" unsigned token',
      detail: 'Accepting unsigned JWTs allows trivial token forgery. Enforce HS256/RS256/ES256 server-side.',
    });
  } else {
    findings.push({
      severity: 'ok',
      title: `Algorithm ${alg}`,
      detail: alg.startsWith('HS')
        ? 'Symmetric HMAC algorithm (shared secret required on issuer and verifier).'
        : 'Asymmetric public-key algorithm (ideal for multi-service verification via JWKS).',
    });
  }

  let isExpired = false;
  let expiresAt: string | undefined;
  let issuedAt: string | undefined;

  if (typeof payload.iat === 'number') {
    issuedAt = new Date(payload.iat * 1000).toISOString();
  }
  if (typeof payload.exp === 'number') {
    expiresAt = new Date(payload.exp * 1000).toISOString();
    if (payload.exp < nowSec) {
      isExpired = true;
      findings.push({
        severity: 'warn',
        title: 'Token Expired',
        detail: `Expired at ${expiresAt} (${Math.round((nowSec - payload.exp) / 60)} min ago).`,
      });
    } else {
      findings.push({
        severity: 'ok',
        title: 'Active Expiration Window',
        detail: `Valid until ${expiresAt}.`,
      });
    }
  } else {
    findings.push({
      severity: 'warn',
      title: 'Missing exp claim',
      detail: 'Tokens without an expiration timestamp remain valid indefinitely unless explicitly revoked.',
    });
  }

  const sensitiveKeys = Object.keys(payload).filter((k) =>
    /password|secret|ssn|credit|card|cvv|private_key|api_key/i.test(k)
  );
  if (sensitiveKeys.length) {
    findings.push({
      severity: 'danger',
      title: `Sensitive claim(s) exposed: ${sensitiveKeys.join(', ')}`,
      detail: 'JWT payloads are Base64URL-encoded, NOT encrypted. Never place secrets or PII inside standard JWS payloads.',
    });
  }

  return {
    header,
    payload,
    signatureB64Url: parts[2],
    signingInput: `${parts[0]}.${parts[1]}`,
    rawParts: [parts[0], parts[1], parts[2]],
    findings,
    isExpired,
    expiresAt,
    issuedAt,
  };
}

const HMAC_HASH: Record<string, string> = {
  HS256: 'SHA-256',
  HS384: 'SHA-384',
  HS512: 'SHA-512',
};

export async function signJwtHmac(
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  secret: string
): Promise<string> {
  const alg = String(header.alg || 'HS256').toUpperCase();
  const hash = HMAC_HASH[alg] || 'SHA-256';
  const enc = new TextEncoder();
  const hPart = bytesToBase64Url(enc.encode(JSON.stringify({ ...header, alg, typ: header.typ || 'JWT' })));
  const pPart = bytesToBase64Url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${hPart}.${pPart}`;

  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(signingInput)));
  return `${signingInput}.${bytesToBase64Url(sig)}`;
}

export async function verifyJwtHmac(token: string, secret: string): Promise<boolean> {
  const decoded = decodeJwtLocal(token);
  const alg = String(decoded.header.alg || '').toUpperCase();
  const hash = HMAC_HASH[alg];
  if (!hash) throw new Error(`Unsupported HMAC algorithm "${alg}". Use HS256, HS384, or HS512.`);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash }, false, ['verify']);
  const sigBytes = base64UrlToBytes(decoded.signatureB64Url);
  return crypto.subtle.verify('HMAC', key, sigBytes as BufferSource, enc.encode(decoded.signingInput));
}

export async function verifyJwtJwk(token: string, jwkJson: string): Promise<boolean> {
  const decoded = decodeJwtLocal(token);
  const alg = String(decoded.header.alg || '').toUpperCase();
  const jwk = JSON.parse(jwkJson) as JsonWebKey;
  const enc = new TextEncoder();
  const sigBytes = base64UrlToBytes(decoded.signatureB64Url);

  if (alg === 'RS256' || alg === 'RS384' || alg === 'RS512') {
    const hash = alg === 'RS512' ? 'SHA-512' : alg === 'RS384' ? 'SHA-384' : 'SHA-256';
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sigBytes as BufferSource, enc.encode(decoded.signingInput));
  }
  if (alg === 'ES256' || alg === 'ES384') {
    const namedCurve = alg === 'ES384' ? 'P-384' : 'P-256';
    const hash = alg === 'ES384' ? 'SHA-384' : 'SHA-256';
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve }, false, ['verify']);
    return crypto.subtle.verify({ name: 'ECDSA', hash }, key, sigBytes as BufferSource, enc.encode(decoded.signingInput));
  }
  throw new Error(`JWK verification supports RS256/RS384/RS512 and ES256/ES384 (got ${alg}).`);
}
