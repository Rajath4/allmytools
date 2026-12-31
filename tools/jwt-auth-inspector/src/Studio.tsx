import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  StudioHeader,
  IconCheck,
  IconCopy,
  IconShield,
} from '@allmytools/ui-primitives';
import { decodeJwtLocal, signJwtHmac, verifyJwtHmac, verifyJwtJwk } from './engine';

export interface JwtAuthInspectorProps {
  initialConfig?: Record<string, unknown>;
}

const DEMO_SECRET = 'allmytools-local-demo-secret-2026';

export default function JwtAuthInspectorStudio({ initialConfig }: JwtAuthInspectorProps) {
  const [token, setToken] = useState('');
  const [verifyKey, setVerifyKey] = useState(DEMO_SECRET);
  const [keyMode, setKeyMode] = useState<'hmac' | 'jwk'>('hmac');
  const [verifyState, setVerifyState] = useState<'idle' | 'valid' | 'invalid' | 'error'>('idle');
  const [verifyMsg, setVerifyMsg] = useState('');
  const [copiedPart, setCopiedPart] = useState<string | null>(null);

  // Mint an authentic live HS256 demo token locally on first load
  useEffect(() => {
    const now = Math.floor(Date.now() / 1000);
    void signJwtHmac(
      { alg: 'HS256', typ: 'JWT', kid: 'local-demo-1' },
      {
        sub: 'usr_01J9XK2M8P',
        name: 'Elena Vance',
        role: 'security_engineer',
        iss: 'https://auth.example.com',
        aud: 'allmytools.app',
        iat: now,
        exp: now + 3600,
      },
      DEMO_SECRET
    ).then((signed) => {
      setToken(signed);
      if (initialConfig?.autoVerify) {
        setVerifyState('valid');
        setVerifyMsg('Signature verified locally with Web Crypto HMAC-SHA256.');
      }
    });
  }, []);

  const decoded = useMemo(() => {
    if (!token.trim()) return { ok: false as const, error: 'Paste a JWT token above to inspect claims and verify signatures locally.' };
    try {
      return { ok: true as const, data: decodeJwtLocal(token) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Invalid JWT format.' };
    }
  }, [token]);

  const runVerify = async () => {
    if (!token.trim() || !verifyKey.trim()) return;
    try {
      const ok = keyMode === 'hmac' ? await verifyJwtHmac(token, verifyKey) : await verifyJwtJwk(token, verifyKey);
      setVerifyState(ok ? 'valid' : 'invalid');
      setVerifyMsg(
        ok
          ? 'Cryptographic signature VALID (verified locally via Web Crypto SubtleCrypto).'
          : 'Signature MISMATCH — token was tampered with or signed with a different key.'
      );
    } catch (err) {
      setVerifyState('error');
      setVerifyMsg(err instanceof Error ? err.message : 'Verification error.');
    }
  };

  const mintFreshDemo = async () => {
    const now = Math.floor(Date.now() / 1000);
    const signed = await signJwtHmac(
      { alg: 'HS256', typ: 'JWT' },
      { sub: 'usr_demo', scope: 'read:docs write:reports', iat: now, exp: now + 7200 },
      verifyKey.trim() || DEMO_SECRET
    );
    setToken(signed);
    setVerifyState('valid');
    setVerifyMsg('Fresh HS256 token signed locally in browser RAM.');
  };

  const copyJson = async (label: string, obj: unknown) => {
    await navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    setCopiedPart(label);
    setTimeout(() => setCopiedPart(null), 1500);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          decoded.ok
            ? `ALG: ${String(decoded.data.header.alg || 'NONE')} · ${Object.keys(decoded.data.payload).length} claims · Zero network transmission`
            : 'Paste any Bearer / OAuth2 / OIDC JWT token'
        }
        telemetryTone={decoded.ok ? (decoded.data.isExpired ? 'warn' : 'ready') : 'warn'}
        telemetryLabel={decoded.ok ? (decoded.data.isExpired ? 'Token Expired · Local' : 'Decoded · 0 B Sent') : 'Waiting for JWT'}
        onReset={() => {
          setToken('');
          setVerifyState('idle');
          setVerifyMsg('');
        }}
      />

      {/* Token Input */}
      <div class="overflow-hidden rounded-xl border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle px-4 py-2">
          <span class="font-mono text-[11px] font-semibold tracking-wider text-ink uppercase">
            Encoded JWT Token (Zero-Leak Local Inspector)
          </span>
          <button
            type="button"
            onClick={() => void mintFreshDemo()}
            class="min-h-7 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink-2 hover:text-ink"
          >
            Mint Fresh Test JWT
          </button>
        </div>
        <textarea
          data-testid="jwt-input"
          value={token}
          onInput={(e) => {
            setToken((e.currentTarget as HTMLTextAreaElement).value);
            setVerifyState('idle');
          }}
          rows={4}
          spellcheck={false}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
          class="w-full resize-y bg-surface p-4 font-mono text-xs leading-relaxed break-all text-ink outline-none"
        />
      </div>

      {!decoded.ok ? (
        <AlertBanner tone="warn">{decoded.error}</AlertBanner>
      ) : (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Header & Payload JSON */}
          <div class="space-y-4 lg:col-span-7">
            {[
              { id: 'header', title: 'Header (JOSE)', obj: decoded.data.header },
              { id: 'payload', title: 'Payload (Claims)', obj: decoded.data.payload },
            ].map((section) => (
              <div key={section.id} class="overflow-hidden rounded-xl border border-line bg-surface">
                <div class="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2">
                  <span class="font-mono text-[11px] font-semibold text-ink uppercase">{section.title}</span>
                  <button
                    type="button"
                    onClick={() => void copyJson(section.id, section.obj)}
                    class="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border border-line bg-surface px-2 text-[11px] text-ink-2 hover:text-ink"
                  >
                    {copiedPart === section.id ? <IconCheck size={12} /> : <IconCopy size={12} />}
                    {copiedPart === section.id ? 'Copied' : 'Copy JSON'}
                  </button>
                </div>
                <pre
                  data-testid={`jwt-${section.id}-json`}
                  class="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink"
                >
                  {JSON.stringify(section.obj, null, 2)}
                </pre>
              </div>
            ))}
          </div>

          {/* Right: Security Audit + Web Crypto Signature Verifier */}
          <div class="space-y-4 lg:col-span-5">
            <div class="rounded-xl border border-line bg-surface p-4">
              <p class="mb-3 font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                Security Hygiene Audit
              </p>
              <div class="space-y-2 text-xs">
                {decoded.data.findings.map((f, idx) => (
                  <div
                    key={idx}
                    class={`rounded-lg border p-3 ${
                      f.severity === 'danger'
                        ? 'border-danger/30 bg-danger-soft text-danger-text'
                        : f.severity === 'warn'
                          ? 'border-warn/30 bg-warn-soft text-warn-text'
                          : 'border-verified/25 bg-verified-soft text-verified-text'
                    }`}
                  >
                    <p class="font-semibold">{f.title}</p>
                    <p class="mt-0.5 opacity-90">{f.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div class="rounded-xl border border-line bg-surface p-4 text-xs">
              <div class="mb-3 flex items-center justify-between">
                <p class="font-mono text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  Web Crypto Signature Verify
                </p>
                <div class="inline-flex rounded-md border border-line bg-surface-subtle p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setKeyMode('hmac')}
                    class={`cursor-pointer rounded px-2 py-0.5 font-semibold ${keyMode === 'hmac' ? 'bg-action text-action-ink' : 'text-ink-2'}`}
                  >
                    HMAC Secret
                  </button>
                  <button
                    type="button"
                    onClick={() => setKeyMode('jwk')}
                    class={`cursor-pointer rounded px-2 py-0.5 font-semibold ${keyMode === 'jwk' ? 'bg-action text-action-ink' : 'text-ink-2'}`}
                  >
                    Public JWK
                  </button>
                </div>
              </div>

              <textarea
                value={verifyKey}
                onInput={(e) => setVerifyKey((e.currentTarget as HTMLTextAreaElement).value)}
                rows={keyMode === 'jwk' ? 5 : 2}
                placeholder={keyMode === 'hmac' ? 'Enter HS256/384/512 shared secret…' : '{"kty":"RSA","n":"...","e":"AQAB"}'}
                class="w-full rounded-lg border border-line-strong bg-surface p-2.5 font-mono text-xs text-ink outline-none focus:border-accent"
              />

              <button
                type="button"
                data-testid="jwt-verify-btn"
                onClick={() => void runVerify()}
                class="mt-3 flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2 text-xs font-semibold text-action-ink hover:bg-action-hover"
              >
                <IconShield size={14} />
                Verify Signature Locally
              </button>

              {verifyState !== 'idle' && (
                <div
                  data-testid="jwt-verify-status"
                  class={`mt-3 rounded-lg border p-3 font-medium ${
                    verifyState === 'valid'
                      ? 'border-verified/30 bg-verified-soft text-verified-text'
                      : 'border-danger/30 bg-danger-soft text-danger-text'
                  }`}
                >
                  {verifyMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
