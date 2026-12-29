import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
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
} from '@allmytools/ui-primitives';
import { pdfUnlockManifest } from '../manifest';

export default function PdfUnlockStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfUnlockManifest), []);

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

  const handleUnlock = async (e?: Event) => {
    e?.preventDefault();
    if (!file || !password) return;
    setError(null);
    setProgress({ percent: 35, message: 'Decrypting locally in RAM via QPDF 12.4.4 WASM…' });
    try {
      const { qpdfDecrypt } = await import('@allmytools/pdf-shared-engine');
      const raw = new Uint8Array(await file.arrayBuffer());
      const decrypted = await qpdfDecrypt(raw, password);
      setOutputBytes(decrypted);
      setProgress(null);
      triggerBlobDownload(decrypted, `${stripExt(file.name)}-unlocked.pdf`, 'application/pdf');
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg.includes('WRONG_PASSWORD') ? 'Incorrect password. Please double-check and try again.' : msg);
    }
  };

  const handleReset = () => {
    setFile(null);
    setOutputBytes(null);
    setPassword('');
    setError(null);
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          file
            ? `${file.name} · ${formatBytes(file.size)}`
            : 'In-memory PDF decryption · Automatic malformed XRef repair'
        }
        telemetryLabel={progress ? 'Local · Decrypting' : 'Local · QPDF In-Memory'}
        telemetryTone={progress ? 'compute' : 'ready'}
        onReset={file ? handleReset : undefined}
      />

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          title="Drop a password-protected PDF to unlock"
          subtitle="Decrypts user-owned documents strictly in local memory with automatic XRef repair."
          ctaLabel="Select Protected PDF"
          sampleLabel="Try Locked Sample (pass: demo)"
          sampleUrl="/samples/sample-locked.pdf"
          sampleName="sample-locked.pdf"
          onFiles={(f) => { setFile(f[0]); setOutputBytes(null); setError(null); }}
          onError={setError}
        />
      ) : (
        <form onSubmit={handleUnlock} class="mx-auto max-w-xl space-y-4 rounded-xl border border-line bg-surface p-6">
          <WindowDropOverlay onFiles={(f) => { setFile(f[0]); setOutputBytes(null); setError(null); }} label="Drop a locked PDF to unlock locally" />
          <div class="border-b border-line pb-3">
            <p class="text-sm font-semibold text-ink">{file.name}</p>
            <p class="font-mono text-xs text-ink-muted tabular-nums">{formatBytes(file.size)}</p>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-ink-2">Document Password</label>
            <input
              type="password"
              value={password}
              onInput={(e) => setPassword(e.currentTarget.value)}
              placeholder={file.name === 'sample-locked.pdf' ? 'Enter "demo"' : 'Enter valid user or owner password'}
              data-testid="unlock-password-input"
              class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={!password || Boolean(progress)}
            data-testid="unlock-submit-btn"
            class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
          >
            <IconDownload size={16} />
            Unlock & Download PDF
          </button>

          {outputBytes && (
            <ExportNotice
              fileName={`${stripExt(file.name)}-unlocked.pdf`}
              sizeBytes={outputBytes.byteLength}
              detail="Decrypted in memory"
            />
          )}
        </form>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-unlock" targetSlugs={pdfUnlockManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-unlocked.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
