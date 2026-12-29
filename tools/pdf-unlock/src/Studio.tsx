import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  TelemetryPill,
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

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · ${formatBytes(file.size)}` : 'Local bank statement decryption · Auto malformed XRef repair'}
        </span>
        <TelemetryPill label={progress ? 'Decrypting locally…' : 'QPDF 12.4.4 · In-RAM Decrypt'} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText="ZERO BANK DATA UPLOADS"
          title="Drop a password-protected PDF to unlock"
          subtitle="Decrypts user-owned statements strictly in local RAM with automatic XRef table repair"
          ctaLabel="Choose Locked PDF"
          sampleLabel="Try Locked Sample (pass: demo)"
          sampleUrl="/samples/sample-locked.pdf"
          sampleName="sample-locked.pdf"
          onFiles={(f) => { setFile(f[0]); setOutputBytes(null); setError(null); }}
          onError={setError}
        />
      ) : (
        <form onSubmit={handleUnlock} class="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-50">{file.name}</p>
              <p class="text-xs text-slate-500 tabular-nums">{formatBytes(file.size)}</p>
            </div>
            <button type="button" onClick={() => { setFile(null); setOutputBytes(null); setPassword(''); }} class="cursor-pointer text-xs text-slate-500 hover:underline">Change</button>
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Document Password</label>
            <input
              type="password"
              value={password}
              onInput={(e) => setPassword(e.currentTarget.value)}
              placeholder={file.name === 'sample-locked.pdf' ? 'Enter "demo"' : 'Enter valid user or owner password'}
              data-testid="unlock-password-input"
              class="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none dark:border-slate-700"
            />
          </div>

          <button
            type="submit"
            disabled={!password || Boolean(progress)}
            data-testid="unlock-submit-btn"
            class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
          >
            <IconDownload size={16} />
            Unlock & Download PDF
          </button>

          {outputBytes && (
            <div class="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
              ✓ Unlocked cleanly ({formatBytes(outputBytes.byteLength)}). Continue directly below without re-uploading.
            </div>
          )}
        </form>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-unlock" targetSlugs={pdfUnlockManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-unlocked.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
