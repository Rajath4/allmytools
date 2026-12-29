import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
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
  IconEye,
  IconCopy,
} from '@allmytools/ui-primitives';
const pdfProtectManifest = getToolLiteById('pdf-protect')!;

function passwordStrength(pw: string): { label: string; score: number } {
  if (!pw) return { label: 'Required', score: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  else if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 0.5;
  return {
    label: score <= 1 ? 'Weak' : score < 2.5 ? 'Fair' : score < 3.5 ? 'Strong' : 'Enterprise',
    score: Math.min(4, Math.ceil(score)),
  };
}

function generateStrongPassword(len = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_';
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => chars[n % chars.length]).join('');
}

export default function PdfProtectStudio() {
  const [files, setFiles] = useState<File[]>([]);
  const [userPassword, setUserPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedPw, setCopiedPw] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState('');
  const [stripMetadata, setStripMetadata] = useState(true);
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
  const [allowAnnotate, setAllowAnnotate] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail: string } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfProtectManifest), []);
  const strength = passwordStrength(userPassword);
  const mismatch = Boolean(confirmPassword && confirmPassword !== userPassword);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) setFiles(early.slice(0, 20));
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) setFiles(res.files.slice(0, 20));
      });
    }
  }, []);

  const handleGeneratePassword = () => {
    const pw = generateStrongPassword(16);
    setUserPassword(pw);
    setConfirmPassword(pw);
    setShowPassword(true);
    setCopiedPw(false);
  };

  const handleCopyPassword = async () => {
    if (!userPassword) return;
    try {
      await navigator.clipboard.writeText(userPassword);
      setCopiedPw(true);
      setTimeout(() => setCopiedPw(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleEncrypt = async () => {
    if (!files.length || !userPassword.trim() || mismatch) return;
    setError(null);
    setProgress({ percent: 15, message: 'Preparing QPDF 12.4.4 AES-256 (R=6) engine…' });
    try {
      const { loadPdfResilient, scrubPdfMetadata, qpdfEncryptAes256, zipSync } = await import('@allmytools/pdf-shared-engine');
      const outputs: Array<{ name: string; bytes: Uint8Array }> = [];

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setProgress({
          percent: 15 + Math.round((i / files.length) * 75),
          message: files.length > 1 ? `Encrypting ${f.name} (${i + 1}/${files.length})…` : 'Scrubbing metadata & encrypting with AES-256 (R=6)…',
        });
        let working = new Uint8Array(await f.arrayBuffer());

        if (stripMetadata) {
          const { doc } = await loadPdfResilient(working, { allowQpdfRepair: true });
          scrubPdfMetadata(doc);
          working = new Uint8Array(await doc.save({ useObjectStreams: true }));
        }

        const encrypted = await qpdfEncryptAes256(working, {
          userPassword: userPassword.trim(),
          ownerPassword: ownerPassword.trim() || undefined,
          permissions: { allowPrint, allowCopy, allowModify, allowAnnotate },
        });
        outputs.push({ name: `${stripExt(f.name)}-protected.pdf`, bytes: encrypted });
      }

      setOutputBytes(outputs[0].bytes);
      setProgress(null);

      if (outputs.length === 1) {
        triggerBlobDownload(outputs[0].bytes, outputs[0].name, 'application/pdf');
        setLastExport({
          fileName: outputs[0].name,
          sizeBytes: outputs[0].bytes.byteLength,
          detail: `AES-256 R=6${stripMetadata ? ' · XMP scrubbed' : ''}`,
        });
      } else {
        const map: Record<string, Uint8Array> = {};
        for (const o of outputs) map[o.name] = o.bytes;
        const zip = zipSync(map, { level: 0 });
        const zipName = `protected-${outputs.length}-pdfs.zip`;
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({
          fileName: zipName,
          sizeBytes: zip.byteLength,
          detail: `${outputs.length} PDFs · AES-256 R=6`,
        });
      }
    } catch (err) {
      setProgress(null);
      setError(err instanceof Error ? err.message : 'Encryption failed.');
    }
  };

  const handleReset = () => {
    setFiles([]);
    setOutputBytes(null);
    setLastExport(null);
    setUserPassword('');
    setConfirmPassword('');
    setOwnerPassword('');
    setError(null);
  };

  const totalBytes = files.reduce((a, f) => a + f.size, 0);

  return (
    <div class="space-y-4">
      {files.length > 0 && (
        <StudioHeader
          meta={files.length === 1 ? `${files[0].name} · ${formatBytes(files[0].size)}` : `${files.length} PDFs queued · ${formatBytes(totalBytes)}`}
          telemetryLabel={progress ? 'Local · Encrypting' : 'Local · QPDF AES-256'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {files.length === 0 ? (
        <Dropzone
          accept="application/pdf"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={20}
          title="Drop 1 or up to 20 PDFs to encrypt with AES-256"
          subtitle="True PDF 2.0 AES-256 (R=6) encryption in RAM with granular permissions and automatic XMP scrubbing."
          ctaLabel="Select PDFs"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => { setFiles(f.slice(0, 20)); setOutputBytes(null); setLastExport(null); }}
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
          <WindowDropOverlay onFiles={(f) => { setFiles(f.slice(0, 20)); setOutputBytes(null); }} label="Drop PDF(s) to protect locally" />
          <div class="flex items-center justify-between border-b border-line pb-3">
            <div class="flex items-center gap-2.5">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg border border-verified/25 bg-verified-soft text-verified-text">
                <IconShield size={17} />
              </div>
              <div>
                <p class="text-sm font-semibold text-ink">
                  {files.length === 1 ? files[0].name : `${files.length} PDF files selected`}
                </p>
                <p class="font-mono text-xs text-ink-muted tabular-nums">
                  {formatBytes(totalBytes)} · PDF 2.0 AES-256 (R=6)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGeneratePassword}
              class="min-h-[32px] cursor-pointer rounded-lg border border-line-strong bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text"
            >
              Generate Strong Key
            </button>
          </div>

          <div class="space-y-3">
            <div>
              <label class="mb-1 flex items-center justify-between text-xs font-semibold text-ink-2">
                <span>Open Password</span>
                <span class={`font-mono text-[11px] ${strength.score >= 3 ? 'text-verified-text' : strength.score >= 2 ? 'text-warn-text' : 'text-ink-muted'}`}>
                  {strength.label}
                </span>
              </label>
              <div class="relative flex items-center gap-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={userPassword}
                  onInput={(e) => setUserPassword(e.currentTarget.value)}
                  placeholder="Enter a strong password"
                  data-testid="protect-password-input"
                  class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2.5 pr-20 font-mono text-sm text-ink placeholder:font-sans placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
                <div class="absolute right-2 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((v) => !v)}
                    class="cursor-pointer rounded p-1.5 text-ink-muted hover:text-ink"
                  >
                    <IconEye size={15} />
                  </button>
                  {userPassword && (
                    <button
                      type="button"
                      aria-label="Copy password"
                      onClick={handleCopyPassword}
                      class="cursor-pointer rounded p-1.5 text-ink-muted hover:text-ink"
                      title={copiedPw ? 'Copied!' : 'Copy password'}
                    >
                      <IconCopy size={14} />
                    </button>
                  )}
                </div>
              </div>
              <div class="mt-1.5 flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} class={`h-1 flex-1 rounded-full ${strength.score >= n ? (strength.score >= 3 ? 'bg-verified' : 'bg-warn') : 'bg-surface-muted'}`} />
                ))}
              </div>
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-ink-2">Confirm Password (Optional Check)</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onInput={(e) => setConfirmPassword(e.currentTarget.value)}
                placeholder="Re-enter password to verify"
                class={`w-full rounded-lg border bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:outline-none ${mismatch ? 'border-danger' : 'border-line-strong focus:border-accent'}`}
              />
              {mismatch && <p class="mt-1 text-[11px] font-medium text-danger-text">Passwords do not match.</p>}
            </div>

            <CollapsibleSection title="Permissions & Owner Key" defaultOpen>
              <input
                type={showPassword ? 'text' : 'password'}
                value={ownerPassword}
                onInput={(e) => setOwnerPassword(e.currentTarget.value)}
                placeholder="Optional separate owner password (auto-generated if blank)"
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
            disabled={!userPassword.trim() || mismatch || Boolean(progress)}
            data-testid="protect-encrypt-btn"
            class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
          >
            <IconDownload size={16} />
            {files.length > 1 ? `Encrypt ${files.length} PDFs (.ZIP)` : 'Encrypt with AES-256 & Download'}
          </button>

          {lastExport && (
            <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />
          )}
        </form>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-protect" targetSlugs={pdfProtectManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(files[0]!.name)}-protected.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
