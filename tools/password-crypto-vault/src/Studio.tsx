import { useEffect, useState } from 'preact/hooks';
import { formatBytes } from '@allmytools/core-shell/client';
import {
  AlertBanner,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
  ToolIcon,
} from '@allmytools/ui-primitives';
import {
  decryptBytesAes256Gcm,
  encryptBytesAes256Gcm,
  generatePassphrase,
  generateSecurePassword,
  generateUlid,
  generateUuidV4,
  hashBytesHex,
} from './engine';

export interface PasswordCryptoVaultProps {
  initialConfig?: Record<string, unknown>;
}

type VaultTab = 'password' | 'hash' | 'aes' | 'ids';

export default function PasswordCryptoVaultStudio({ initialConfig }: PasswordCryptoVaultProps) {
  const [tab, setTab] = useState<VaultTab>(
    initialConfig?.tab === 'hash'
      ? 'hash'
      : initialConfig?.tab === 'aes'
        ? 'aes'
        : initialConfig?.tab === 'ids'
          ? 'ids'
          : 'password'
  );

  // Password state
  const [pwMode, setPwMode] = useState<'random' | 'passphrase'>('random');
  const [pwLen, setPwLen] = useState(20);
  const [useLower, setUseLower] = useState(true);
  const [useUpper, setUseUpper] = useState(true);
  const [useDigits, setUseDigits] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [noAmbiguous, setNoAmbiguous] = useState(true);
  const [wordCount, setWordCount] = useState(5);
  const [generatedPw, setGeneratedPw] = useState('');
  const [entropyBits, setEntropyBits] = useState(0);

  // Hash state
  const [hashText, setHashText] = useState('allmytools.app local zero-upload verification');
  const [hashFileName, setHashFileName] = useState<string | null>(null);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [expectedHash, setExpectedHash] = useState('');

  // AES-256-GCM state
  const [aesMode, setAesMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [aesPass, setAesPass] = useState('');
  const [aesFile, setAesFile] = useState<File | null>(null);
  const [aesBusy, setAesBusy] = useState(false);

  // UUID / ULID state
  const [idType, setIdType] = useState<'uuid' | 'ulid'>('uuid');
  const [idCount, setIdCount] = useState(8);
  const [idList, setIdList] = useState<string[]>([]);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const regenPassword = () => {
    const res =
      pwMode === 'random'
        ? generateSecurePassword({
            length: pwLen,
            lower: useLower,
            upper: useUpper,
            digits: useDigits,
            symbols: useSymbols,
            excludeAmbiguous: noAmbiguous,
          })
        : generatePassphrase(wordCount, '-', true);
    setGeneratedPw(res.value);
    setEntropyBits(res.entropyBits);
  };

  const regenIds = (type = idType, count = idCount) => {
    const next: string[] = [];
    for (let i = 0; i < count; i++) next.push(type === 'uuid' ? generateUuidV4() : generateUlid());
    setIdList(next);
  };

  const computeHashes = async (bytes: Uint8Array) => {
    const [s256, s512, s384, s1] = await Promise.all([
      hashBytesHex(bytes, 'SHA-256'),
      hashBytesHex(bytes, 'SHA-512'),
      hashBytesHex(bytes, 'SHA-384'),
      hashBytesHex(bytes, 'SHA-1'),
    ]);
    setHashes({ 'SHA-256': s256, 'SHA-512': s512, 'SHA-384': s384, 'SHA-1': s1 });
  };

  useEffect(() => {
    regenPassword();
  }, [pwMode, pwLen, useLower, useUpper, useDigits, useSymbols, noAmbiguous, wordCount]);

  useEffect(() => {
    regenIds();
  }, [idType, idCount]);

  useEffect(() => {
    if (!hashFileName) {
      void computeHashes(new TextEncoder().encode(hashText));
    }
  }, [hashText, hashFileName]);

  const copyText = async (key: string, val: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const runAesFile = async () => {
    if (!aesFile || !aesPass) {
      setError('Select a file and enter a passphrase.');
      return;
    }
    setAesBusy(true);
    setError(null);
    setExportNotice(null);
    try {
      const raw = new Uint8Array(await aesFile.arrayBuffer());
      if (aesMode === 'encrypt') {
        const enc = await encryptBytesAes256Gcm(raw, aesPass);
        const name = `${aesFile.name}.amtenc`;
        triggerBlobDownload(new Blob([enc as BlobPart], { type: 'application/octet-stream' }), name);
        setExportNotice({ name, bytes: enc.byteLength });
      } else {
        const dec = await decryptBytesAes256Gcm(raw, aesPass);
        const name = aesFile.name.endsWith('.amtenc') ? aesFile.name.slice(0, -7) : `decrypted-${aesFile.name}`;
        triggerBlobDownload(new Blob([dec as BlobPart], { type: 'application/octet-stream' }), name);
        setExportNotice({ name, bytes: dec.byteLength });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AES-256-GCM operation failed.');
    } finally {
      setAesBusy(false);
    }
  };

  const hashMatches =
    expectedHash.trim().length >= 8 &&
    Object.values(hashes).some((h) => h.toLowerCase() === expectedHash.trim().toLowerCase());

  return (
    <div class="space-y-4">
      <StudioHeader
        meta="Hardware CSPRNG · SubtleCrypto SHA-256/512 · PBKDF2 (600k) + AES-256-GCM"
        telemetryTone="ready"
        telemetryLabel="Web Crypto · 0 B Uploaded"
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      {/* Tab Strip */}
      <div class="flex flex-wrap gap-1.5 rounded-xl border border-line bg-surface p-2 text-xs">
        {(
          [
            ['password', 'Password & Passphrase'],
            ['hash', 'SHA-256 / 512 File Checksum'],
            ['aes', 'AES-256-GCM File Vault'],
            ['ids', 'UUID v4 & ULID'],
          ] as Array<[VaultTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-testid={`vault-tab-${id}`}
            onClick={() => {
              setTab(id);
              setError(null);
            }}
            class={`min-h-9 cursor-pointer rounded-lg px-3 py-1.5 font-semibold transition-colors ${
              tab === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:bg-surface-subtle hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'password' && (
        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-8">
            <div class="rounded-xl border border-line bg-surface p-5">
              <div class="mb-2 flex items-center justify-between text-xs">
                <span class="font-mono text-[11px] font-semibold text-ink-muted uppercase">CSPRNG Generated Secret</span>
                <span class="rounded bg-verified-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-verified-text tabular-nums">
                  {entropyBits} bits entropy · {entropyBits >= 100 ? 'Military Grade' : entropyBits >= 72 ? 'Strong' : 'Moderate'}
                </span>
              </div>
              <div
                data-testid="generated-password"
                class="rounded-lg border border-line-strong bg-surface-subtle p-4 font-mono text-lg font-bold break-all text-ink select-all"
              >
                {generatedPw}
              </div>
              <div class="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('pw', generatedPw)}
                  class="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-action px-4 text-xs font-semibold text-action-ink hover:bg-action-hover"
                >
                  {copiedKey === 'pw' ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  {copiedKey === 'pw' ? 'Copied' : 'Copy Secret'}
                </button>
                <button
                  type="button"
                  data-testid="regen-password-btn"
                  onClick={regenPassword}
                  class="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-accent"
                >
                  Regenerate
                </button>
              </div>
            </div>
          </div>

          <aside class="lg:col-span-4">
            <div class="space-y-4 rounded-xl border border-line bg-surface p-5 text-xs">
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPwMode('random')}
                  class={`min-h-9 cursor-pointer rounded-lg border font-semibold ${
                    pwMode === 'random' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                  }`}
                >
                  Characters
                </button>
                <button
                  type="button"
                  onClick={() => setPwMode('passphrase')}
                  class={`min-h-9 cursor-pointer rounded-lg border font-semibold ${
                    pwMode === 'passphrase' ? 'border-accent bg-accent-soft text-accent-text' : 'border-line bg-surface-subtle text-ink-2'
                  }`}
                >
                  Diceware Words
                </button>
              </div>

              {pwMode === 'random' ? (
                <div class="space-y-3">
                  <div>
                    <div class="mb-1 flex justify-between">
                      <span class="font-semibold text-ink">Length</span>
                      <span class="font-mono font-bold text-ink tabular-nums">{pwLen} chars</span>
                    </div>
                    <input type="range" min={8} max={64} value={pwLen} onInput={(e) => setPwLen(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                  </div>
                  <div class="space-y-2 text-ink-2">
                    {[
                      ['Lowercase (a–z)', useLower, setUseLower],
                      ['Uppercase (A–Z)', useUpper, setUseUpper],
                      ['Digits (0–9)', useDigits, setUseDigits],
                      ['Symbols (!@#…)', useSymbols, setUseSymbols],
                      ['Exclude ambiguous (Il1O0)', noAmbiguous, setNoAmbiguous],
                    ].map(([label, val, setter]) => (
                      <label key={label as string} class="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={val as boolean}
                          onChange={(e) => (setter as (v: boolean) => void)((e.currentTarget as HTMLInputElement).checked)}
                          class="h-4 w-4 accent-accent"
                        />
                        {label as string}
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <div class="mb-1 flex justify-between">
                    <span class="font-semibold text-ink">Word Count</span>
                    <span class="font-mono font-bold text-ink tabular-nums">{wordCount} words</span>
                  </div>
                  <input type="range" min={3} max={10} value={wordCount} onInput={(e) => setWordCount(Number((e.currentTarget as HTMLInputElement).value))} class="w-full accent-accent" />
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {tab === 'hash' && (
        <div class="space-y-4">
          <div class="rounded-xl border border-line bg-surface p-5 text-xs">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-[11px] font-semibold text-ink uppercase">
                {hashFileName ? `Hashed Local File: ${hashFileName}` : 'Text or File Checksum Input'}
              </span>
              <div class="flex gap-2">
                <label class="inline-flex min-h-8 cursor-pointer items-center rounded-md border border-line-strong bg-surface-subtle px-3 font-semibold text-ink hover:border-accent">
                  Hash Any Local File
                  <input
                    type="file"
                    class="sr-only"
                    onChange={async (e) => {
                      const f = (e.currentTarget as HTMLInputElement).files?.[0];
                      if (!f) return;
                      setHashFileName(`${f.name} (${formatBytes(f.size)})`);
                      await computeHashes(new Uint8Array(await f.arrayBuffer()));
                      (e.currentTarget as HTMLInputElement).value = '';
                    }}
                  />
                </label>
                {hashFileName && (
                  <button
                    type="button"
                    onClick={() => setHashFileName(null)}
                    class="min-h-8 cursor-pointer rounded-md border border-line px-2.5 text-ink-2 hover:text-ink"
                  >
                    Switch to Text
                  </button>
                )}
              </div>
            </div>
            {!hashFileName && (
              <textarea
                value={hashText}
                onInput={(e) => setHashText((e.currentTarget as HTMLTextAreaElement).value)}
                rows={3}
                class="w-full rounded-lg border border-line-strong bg-surface-subtle p-3 font-mono text-xs text-ink outline-none focus:border-accent"
              />
            )}

            <div class="mt-4 space-y-2">
              {Object.entries(hashes).map(([alg, digest]) => (
                <div key={alg} class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-subtle px-3.5 py-2.5">
                  <div class="min-w-0 flex-1">
                    <span class="font-mono text-[10px] font-bold text-ink-muted uppercase">{alg}</span>
                    <p data-testid={`hash-${alg.toLowerCase()}`} class="mt-0.5 font-mono text-xs break-all text-ink">
                      {digest}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copyText(alg, digest)}
                    class="min-h-8 shrink-0 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink-2 hover:text-ink"
                  >
                    {copiedKey === alg ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>

            <div class="mt-4 border-t border-line pt-4">
              <label for="verify-expected-hash" class="mb-1 block font-semibold text-ink">
                Verify Expected Checksum (Paste SHA-256 / SHA-512)
              </label>
              <input
                id="verify-expected-hash"
                type="text"
                value={expectedHash}
                onInput={(e) => setExpectedHash((e.currentTarget as HTMLInputElement).value)}
                placeholder="Paste publisher checksum to verify integrity…"
                class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink outline-none focus:border-accent"
              />
              {expectedHash.trim().length >= 8 && (
                <p class={`mt-2 font-mono text-xs font-semibold ${hashMatches ? 'text-verified-text' : 'text-danger-text'}`}>
                  {hashMatches ? '✓ EXACT CHECKSUM MATCH' : '✗ CHECKSUM DOES NOT MATCH'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'aes' && (
        <div class="rounded-xl border border-line bg-surface p-5 text-xs">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="font-semibold text-ink">Authenticated AES-256-GCM Local File Vault</p>
              <p class="mt-0.5 text-ink-muted">PBKDF2-SHA256 (600,000 iterations) + random 128-bit salt &amp; 96-bit IV · 100% browser Web Crypto</p>
            </div>
            <div class="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5">
              {(['encrypt', 'decrypt'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAesMode(m)}
                  class={`min-h-8 cursor-pointer rounded-md px-3 font-semibold capitalize ${
                    aesMode === m ? 'bg-action text-action-ink' : 'text-ink-2'
                  }`}
                >
                  {m} File
                </button>
              ))}
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label class="mb-1.5 block font-semibold text-ink">
                {aesMode === 'encrypt' ? 'Select Any File to Encrypt' : 'Select .amtenc Vault File to Decrypt'}
              </label>
              <label class="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-dashed border-line-strong bg-surface-subtle px-4 font-medium text-ink hover:border-accent">
                {aesFile ? `${aesFile.name} (${formatBytes(aesFile.size)})` : 'Choose Local File…'}
                <input
                  type="file"
                  class="sr-only"
                  onChange={(e) => {
                    const f = (e.currentTarget as HTMLInputElement).files?.[0] || null;
                    setAesFile(f);
                  }}
                />
              </label>
            </div>

            <div>
              <label for="aes-passphrase" class="mb-1.5 block font-semibold text-ink">Passphrase</label>
              <input
                id="aes-passphrase"
                type="password"
                value={aesPass}
                onInput={(e) => setAesPass((e.currentTarget as HTMLInputElement).value)}
                placeholder="Enter strong encryption passphrase…"
                class="h-11 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink outline-none focus:border-accent"
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="aes-execute-btn"
            disabled={aesBusy || !aesFile || !aesPass}
            onClick={() => void runAesFile()}
            class="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-action px-5 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-50"
          >
            <ToolIcon name="lock" size={15} />
            {aesBusy
              ? 'Deriving Key (600k PBKDF2)…'
              : aesMode === 'encrypt'
                ? 'Encrypt & Download .amtenc'
                : 'Decrypt & Restore Original File'}
          </button>
        </div>
      )}

      {tab === 'ids' && (
        <div class="rounded-xl border border-line bg-surface p-5 text-xs">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div class="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5">
              {(['uuid', 'ulid'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setIdType(t)}
                  class={`min-h-8 cursor-pointer rounded-md px-3 font-mono font-semibold uppercase ${
                    idType === t ? 'bg-action text-action-ink' : 'text-ink-2'
                  }`}
                >
                  {t === 'uuid' ? 'UUID v4' : 'ULID (Sortable)'}
                </button>
              ))}
            </div>
            <div class="flex items-center gap-2">
              <select
                value={idCount}
                onChange={(e) => setIdCount(Number((e.currentTarget as HTMLSelectElement).value))}
                class="h-8 rounded-md border border-line bg-surface px-2 font-mono text-xs text-ink"
              >
                {[1, 5, 8, 20, 50].map((n) => (
                  <option key={n} value={n}>{n} IDs</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => regenIds()}
                class="min-h-8 cursor-pointer rounded-md border border-line-strong bg-surface px-3 font-semibold text-ink hover:border-accent"
              >
                Regenerate
              </button>
              <button
                type="button"
                onClick={() => void copyText('ids', idList.join('\n'))}
                class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md bg-action px-3 font-semibold text-action-ink"
              >
                <IconDownload size={12} />
                {copiedKey === 'ids' ? 'Copied All' : 'Copy All'}
              </button>
            </div>
          </div>
          <pre class="overflow-x-auto rounded-lg border border-line bg-surface-subtle p-4 font-mono text-xs leading-loose text-ink select-all">
            {idList.join('\n')}
          </pre>
        </div>
      )}
    </div>
  );
}
