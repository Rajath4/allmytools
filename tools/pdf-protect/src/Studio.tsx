import { useEffect, useMemo, useState } from 'preact/hooks';
import { formatBytes, getAdaptiveMaxFileSizeMB } from '@allmytools/core-shell';
import { readAndPurgeHandoff } from '@allmytools/storage-opfs';
import {
  Dropzone,
  CollapsibleSection,
  TelemetryPill,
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

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-400">
          {file ? `${file.name} · ${formatBytes(file.size)}` : 'True PDF 2.0 AES-256 (R=6) · Passwords never leave RAM'}
        </span>
        <TelemetryPill label={progress ? 'Encrypting AES-256…' : 'QPDF 12.4.4 · AES-256 R=6'} tone={progress ? 'compute' : 'ready'} />
      </div>

      {progress && <ProgressBanner percent={progress.percent} message={progress.message} />}
      {error && <div role="alert" class="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">{error}</div>}

      {!file ? (
        <Dropzone
          accept="application/pdf"
          maxFileSizeMB={maxSizeMB}
          badgeText="TRUE AES-256 (R=6) + XMP SCRUB"
          title="Drop a PDF to encrypt with AES-256"
          subtitle="Your file and password stay 100% in local RAM — zero logging, zero uploads"
          ctaLabel="Choose PDF Locally"
          sampleLabel="Try Sample Report"
          sampleUrl="/samples/sample-document.pdf"
          sampleName="sample-document.pdf"
          onFiles={(f) => { setFile(f[0]); setOutputBytes(null); }}
          onError={setError}
        />
      ) : (
        <div class="mx-auto max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div class="flex items-center gap-2.5">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400">
                <IconShield size={18} />
              </div>
              <div>
                <p class="text-sm font-semibold text-slate-900 dark:text-slate-50">{file.name}</p>
                <p class="text-xs text-slate-500 tabular-nums">{formatBytes(file.size)} · Ready to encrypt</p>
              </div>
            </div>
            <button type="button" onClick={() => { setFile(null); setOutputBytes(null); }} class="cursor-pointer text-xs text-slate-500 hover:underline">Change</button>
          </div>

          <div class="space-y-3">
            <div>
              <label class="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Document Open Password (User)</span>
                <span class={`text-[11px] ${strength.score >= 3 ? 'text-teal-600' : strength.score >= 2 ? 'text-amber-600' : 'text-slate-400'}`}>{strength.label}</span>
              </label>
              <input
                type="password"
                value={userPassword}
                onInput={(e) => setUserPassword(e.currentTarget.value)}
                placeholder="Enter a strong password"
                data-testid="protect-password-input"
                class="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none dark:border-slate-700"
              />
              <div class="mt-1.5 flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} class={`h-1 flex-1 rounded-full ${strength.score >= n ? (strength.score >= 3 ? 'bg-teal-500' : 'bg-amber-500') : 'bg-slate-200 dark:bg-slate-700'}`} />
                ))}
              </div>
            </div>

            <CollapsibleSection title="Granular Permissions & Owner Password" defaultOpen>
              <input
                type="password"
                value={ownerPassword}
                onInput={(e) => setOwnerPassword(e.currentTarget.value)}
                placeholder="Optional owner/permissions password (random if blank)"
                class="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs focus:border-teal-600 focus:outline-none dark:border-slate-700"
              />
              <div class="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-700 dark:text-slate-300">
                <label class="flex items-center gap-2"><input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.currentTarget.checked)} class="accent-teal-600" /> Allow Printing</label>
                <label class="flex items-center gap-2"><input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.currentTarget.checked)} class="accent-teal-600" /> Allow Copy Text</label>
                <label class="flex items-center gap-2"><input type="checkbox" checked={allowModify} onChange={(e) => setAllowModify(e.currentTarget.checked)} class="accent-teal-600" /> Allow Editing</label>
                <label class="flex items-center gap-2"><input type="checkbox" checked={allowAnnotate} onChange={(e) => setAllowAnnotate(e.currentTarget.checked)} class="accent-teal-600" /> Allow Comments</label>
              </div>
              <label class="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                <span>Scrub Info + XMP XML Metadata (Recommended)</span>
                <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.currentTarget.checked)} class="h-4 w-4 accent-teal-600" />
              </label>
            </CollapsibleSection>
          </div>

          <button
            type="button"
            disabled={!userPassword.trim() || Boolean(progress)}
            onClick={handleEncrypt}
            data-testid="protect-encrypt-btn"
            class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950"
          >
            <IconDownload size={16} />
            Encrypt with AES-256 & Download
          </button>

          {outputBytes && (
            <div class="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
              ✓ Encrypted with PDF 2.0 AES-256 R=6 ({formatBytes(outputBytes.byteLength)}).{' '}
              {stripMetadata ? 'Info + XMP metadata scrubbed.' : ''}
            </div>
          )}
        </div>
      )}

      {outputBytes && (
        <ChainBar sourceTool="pdf-protect" targetSlugs={pdfProtectManifest.chainTargets} getFiles={() => [new File([outputBytes as BlobPart], `${stripExt(file!.name)}-protected.pdf`, { type: 'application/pdf' })]} />
      )}
    </div>
  );
}
