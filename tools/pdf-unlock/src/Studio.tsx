import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB, getToolLiteById } from '@allmytools/core-shell/client';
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
  IconEye,
} from '@allmytools/ui-primitives';
const pdfUnlockManifest = getToolLiteById('pdf-unlock')!;

interface EncryptionScan {
  encrypted: boolean;
  needsUserPassword: boolean;
  cipher: string;
  permissions: { print: boolean; copy: boolean; modify: boolean; annotate: boolean };
}

export default function PdfUnlockStudio() {
  const [files, setFiles] = useState<File[]>([]);
  const [scan, setScan] = useState<EncryptionScan | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [lastExport, setLastExport] = useState<{ fileName: string; sizeBytes: number; detail: string } | null>(null);
  const maxSizeMB = useMemo(() => getAdaptiveMaxFileSizeMB(pdfUnlockManifest), []);

  useEffect(() => {
    const early = getEarlyDroppedFiles();
    if (early.length > 0) inspectFiles(early);
    const handoffId = new URLSearchParams(window.location.search).get('handoff');
    if (handoffId) {
      readAndPurgeHandoff(handoffId).then((res) => {
        if (res?.files?.length) inspectFiles(res.files);
      });
    }
  }, []);

  const inspectFiles = async (incoming: File[]) => {
    const slice = incoming.slice(0, 20);
    setFiles(slice);
    setOutputBytes(null);
    setLastExport(null);
    setError(null);
    setScan(null);

    try {
      const { qpdfEncryptionInfo } = await import('@allmytools/pdf-shared-engine');
      const raw = new Uint8Array(await slice[0].arrayBuffer());
      const info = await qpdfEncryptionInfo(raw);
      setScan(info);
    } catch {
      // Fallback: prompt password directly
      setScan({
        encrypted: true,
        needsUserPassword: true,
        cipher: 'Protected PDF',
        permissions: { print: false, copy: false, modify: false, annotate: false },
      });
    }
  };

  const canUnlockOwnerOnly = Boolean(scan && scan.encrypted && !scan.needsUserPassword);

  const handleUnlock = async (e?: Event) => {
    e?.preventDefault();
    if (!files.length) return;
    if (!canUnlockOwnerOnly && !password) return;
    setError(null);
    setProgress({ percent: 30, message: 'Decrypting locally in RAM via QPDF 12.4.4 WASM…' });
    try {
      const { qpdfDecrypt, qpdfUnlockOwnerOnly, zipSync } = await import('@allmytools/pdf-shared-engine');
      const outputs: Array<{ name: string; bytes: Uint8Array }> = [];

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setProgress({
          percent: 30 + Math.round((i / files.length) * 60),
          message: files.length > 1 ? `Unlocking ${f.name} (${i + 1}/${files.length})…` : 'Decrypting locally in RAM…',
        });
        const raw = new Uint8Array(await f.arrayBuffer());
        const decrypted =
          canUnlockOwnerOnly && !password
            ? await qpdfUnlockOwnerOnly(raw)
            : await qpdfDecrypt(raw, password);
        outputs.push({ name: `${stripExt(f.name)}-unlocked.pdf`, bytes: decrypted });
      }

      setOutputBytes(outputs[0].bytes);
      setProgress(null);

      if (outputs.length === 1) {
        triggerBlobDownload(outputs[0].bytes, outputs[0].name, 'application/pdf');
        setLastExport({
          fileName: outputs[0].name,
          sizeBytes: outputs[0].bytes.byteLength,
          detail: canUnlockOwnerOnly && !password ? 'Owner restrictions cleared' : 'Decrypted in memory',
        });
      } else {
        const map: Record<string, Uint8Array> = {};
        for (const o of outputs) map[o.name] = o.bytes;
        const zip = zipSync(map, { level: 0 });
        const zipName = `unlocked-${outputs.length}-pdfs.zip`;
        triggerBlobDownload(zip, zipName, 'application/zip');
        setLastExport({
          fileName: zipName,
          sizeBytes: zip.byteLength,
          detail: `${outputs.length} PDFs unlocked`,
        });
      }
    } catch (err) {
      setProgress(null);
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg.includes('WRONG_PASSWORD') ? 'Incorrect password. Please double-check and try again.' : msg);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setScan(null);
    setOutputBytes(null);
    setLastExport(null);
    setPassword('');
    setError(null);
  };

  const file = files[0] || null;

  return (
    <div class="space-y-4">
      {file && (
        <StudioHeader
          meta={files.length === 1 ? `${file.name} · ${formatBytes(file.size)}` : `${files.length} PDFs queued`}
          telemetryLabel={progress ? 'Local · Decrypting' : scan ? `Local · ${scan.cipher}` : 'Local · QPDF In-Memory'}
          telemetryTone={progress ? 'compute' : 'ready'}
          onReset={handleReset}
        />
      )}

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          multiple
          maxFileSizeMB={maxSizeMB}
          maxBatchCount={20}
          title="Drop 1 or up to 20 protected PDFs to unlock"
          subtitle="Decrypts user-owned documents strictly in RAM, clears owner print/copy locks in 1 click, and repairs XRef tables."
          ctaLabel="Select Protected PDFs"
          sampleLabel="Try Locked Sample (pass: demo)"
          sampleUrl="/samples/sample-locked.pdf"
          sampleName="sample-locked.pdf"
          onFiles={inspectFiles}
          onError={setError}
        />
      ) : (
        <form onSubmit={handleUnlock} class="mx-auto max-w-xl space-y-4 rounded-xl border border-line bg-surface p-6">
          <WindowDropOverlay onFiles={inspectFiles} label="Drop protected PDF(s) to unlock locally" />
          <div class="flex items-center justify-between border-b border-line pb-3">
            <div>
              <p class="text-sm font-semibold text-ink">{files.length === 1 ? file.name : `${files.length} PDFs queued`}</p>
              <p class="font-mono text-xs text-ink-muted tabular-nums">
                {formatBytes(files.reduce((a, f) => a + f.size, 0))} · {scan ? scan.cipher : 'Inspecting encryption…'}
              </p>
            </div>
            {scan && (
              <span class={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${scan.encrypted ? 'border-warn/30 bg-warn-soft text-warn-text' : 'border-verified/25 bg-verified-soft text-verified-text'}`}>
                {scan.encrypted ? (scan.needsUserPassword ? 'Password Locked' : 'Owner Restricted') : 'Unencrypted'}
              </span>
            )}
          </div>

          {scan && !scan.encrypted && (
            <AlertBanner tone="info">
              This PDF has no encryption or password restrictions — it is already unlocked.
            </AlertBanner>
          )}

          {canUnlockOwnerOnly && (
            <AlertBanner tone="success">
              Owner-only restrictions detected (open password is empty). Click below to remove print/copy/edit restrictions immediately without entering a password.
            </AlertBanner>
          )}

          {(!scan || scan.needsUserPassword) && (
            <div>
              <label class="mb-1 block text-xs font-semibold text-ink-2">
                {files.length > 1 ? 'Shared Document Password' : 'Document Password'}
              </label>
              <div class="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                  placeholder={file.name === 'sample-locked.pdf' ? 'Enter "demo"' : 'Enter valid user or owner password'}
                  data-testid="unlock-password-input"
                  class="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2.5 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((v) => !v)}
                  class="absolute right-2.5 cursor-pointer rounded p-1 text-ink-muted hover:text-ink"
                >
                  <IconEye size={15} />
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={Boolean(progress) || (scan ? !scan.encrypted || (scan.needsUserPassword && !password) : !password)}
            data-testid="unlock-submit-btn"
            class="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-action px-4 py-2.5 text-sm font-semibold text-action-ink transition-colors duration-100 hover:bg-action-hover disabled:opacity-50"
          >
            <IconDownload size={16} />
            {canUnlockOwnerOnly
              ? 'Remove Restrictions & Download PDF'
              : files.length > 1
                ? `Unlock ${files.length} PDFs (.ZIP)`
                : 'Unlock & Download PDF'}
          </button>

          {lastExport && (
            <ExportNotice fileName={lastExport.fileName} sizeBytes={lastExport.sizeBytes} detail={lastExport.detail} />
          )}
        </form>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-unlock" targetSlugs={pdfUnlockManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-unlocked.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
