import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  StudioHeader,
  AlertBanner,
  ExportNotice,
  WindowDropOverlay,
  ProgressBanner,
  ChainBar,
  triggerBlobDownload,
  stripExt,
  getEarlyDroppedFiles,
  IconDownload,
  IconShield,
} from '@allmytools/ui-primitives';
import { pdfProtectManifest } from '../manifest';

function passwordStrength(pw: string): { label: string; score: number } {
  if (!pw) return { label: 'Required', score: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  return { label: score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Strong' : 'Enterprise', score };
}

export default function PdfProtectStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [stripMetadata, setStripMetadata] = useState(true);
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
  const [allowAnnotate, setAllowAnnotate] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfProtectManifest), []);
  const strength = passwordStrength(userPassword);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) setFile(early[0]);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.[0]) setFile(res.files[0]);
      });
    }
  }, []);

  const handleEncrypt = async () => {
    if (!file || !userPassword.trim()) return;
    setError(null);
    setProgress({ percent: 25, message: 'Scrubbing Info & XMP XML metadata…' });
    try {
      const { loadPdfResilient, scrubPdfMetadata, qpdfEncryptAes256 } = await import('@allmytools/pdf-shared-engine');
      let working = new Uint8Array(await file.arrayBuffer());

      if (stripMetadata) {
        const { doc } = await loadPdfResilient(working, { allowQpdfRepair: true });
        scrubPdfMetadata(doc);
        working = new Uint8Array(await doc.save({ useObjectStreams: true }));
      }

      setProgress({ percent: 65, message: 'Encrypting with QPDF 12.4.4 AES-256 (R=6)…' });
      const encrypted = await qpdfEncryptAes256(working, {
        userPassword: userPassword.trim(),
        ownerPassword: ownerPassword.trim() || undefined,
        permissions: { allowPrint, allowCopy, allowModify, allowAnnotate },
      });
      setOutputBytes(encrypted);
      setProgress(null);
      triggerBlobDownload(encrypted, `${stripExt(file.name)}-protected.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Encryption failed.');
    }
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setUserPassword('');
    setOwnerPassword('');
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${formatBytes(file.size)}`
            : 'PDF 2.0 AES-256 (R=6) · Passwords stay strictly in memory'
        }
        telemetryLabel={progress ? 'Local · Encrypting' : 'Local · QPDF AES-256'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a PDF to encrypt with AES-256"
          subtitle="Files and passwords remain strictly in local memory with automatic metadata scrubbing."
          ctaLabel="Select PDF"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => { setFile(f[0]); setOutputBytes(null); }}
          onError={setError}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleEncrypt();
          }}
          class="mx-auto max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-6"
        >
          <WindowDropOverlay onFiles={(f) => { setFile(f[0]); setOutputBytes(null); }} label="Drop a PDF to protect locally" />
          <div class="flex items-center justify-between border-b border-line pb-3">
            <div class="flex items-center gap-2.5">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-verified/25 bg-verified-soft text-verified-text">
                <IconShield size={17} />
              </div>
              <div>
                <p class="text-sm font-semibold text-ink">{file.name}</p>
                <p class="font-mono text-xs text-ink-muted tabular-nums">{formatBytes(file.size)} · Ready to encrypt</p>
              </div>
            </div>
          </div>

          <div class="space-y-3">
            <div>
              <label class="mb-1 flex items-center justify-between text-xs font-semibold text-ink-2">
                <span>Open Password</span>
                <span class={`font-mono text-[11px] ${strength.score >= 3 ? 'text-verified-text' : strength.score >= 2 ? 'text-warn-text' : 'text-ink-muted'}`}>{strength.label}</span>
              </label>
              <input
                type="password"
                value={userPassword}
                onInput={(e) => setUserPassword(e.currentTarget.value)}
                placeholder="Enter a strong password"
                data-testid="protect-password-input"
                class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              <div class="mt-1.5 flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} class={`h-1 flex-1 rounded-full ${strength.score >= n ? (strength.score >= 3 ? 'bg-verified' : 'bg-warn') : 'bg-surface-muted'}`} />
                ))}
              </div>
            </div>

            <CollapsibleSection title="Permissions & Owner Key" defaultOpen>
              <input
                type="password"
                value={ownerPassword}
                onInput={(e) => setOwnerPassword(e.currentTarget.value)}
                placeholder="Optional owner password (random if blank)"
                class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
              <div class="grid grid-cols-2 gap-2 pt-1 text-xs text-ink-2">
                <label class="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.currentTarget.checked)} class="accent-accent" /> Allow Printing</label>
                <label class="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.currentTarget.checked)} class="accent-accent" /> Allow Copy Text</label>
                <label class="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={allowModify} onChange={(e) => setAllowModify(e.currentTarget.checked)} class="accent-accent" /> Allow Editing</label>
                <label class="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={allowAnnotate} onChange={(e) => setAllowAnnotate(e.currentTarget.checked)} class="accent-accent" /> Allow Comments</label>
              </div>
              <label class="flex cursor-pointer items-center justify-between border-t border-line pt-2.5 text-xs text-ink-2">
                <span>Scrub Info + XMP Metadata (Recommended)</span>
                <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.currentTarget.checked)} class="h-4 w-4 accent-accent" />
              </label>
            </CollapsibleSection>
          </div>

          <button
            type="submit"
            disabled={!userPassword.trim() || Boolean(progress)}
            data-testid="protect-encrypt-btn"
            class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
          >
            <IconDownload size={16} />
            Encrypt with AES-256 & Download
          </button>

          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-protected.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail={`AES-256 R=6${stripMetadata ? ' · XMP scrubbed' : ''}`}
            />
          )}
        </form>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-protect" targetSlugs={pdfProtectManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-protected.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
