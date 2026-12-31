import { useMemo, useState } from 'preact/hooks';
import {
  AlertBanner,
  ExportNotice,
  StudioHeader,
  triggerBlobDownload,
  IconCheck,
  IconCopy,
  IconDownload,
} from '@allmytools/ui-primitives';
import {
  buildVcardQrPayload,
  buildWifiQrPayload,
  encodeQrMatrix,
  renderQrSvg,
  type QrEcLevel,
} from './qr-encoder';

export interface QrBarcodeStudioProps {
  initialConfig?: Record<string, unknown>;
}

type QrKind = 'url' | 'wifi' | 'vcard' | 'email';

export default function QrBarcodeStudio({ initialConfig }: QrBarcodeStudioProps) {
  const [kind, setKind] = useState<QrKind>(
    initialConfig?.kind === 'wifi'
      ? 'wifi'
      : initialConfig?.kind === 'vcard'
        ? 'vcard'
        : initialConfig?.kind === 'email'
          ? 'email'
          : 'url'
  );
  const [urlText, setUrlText] = useState('https://allmytools.app');
  const [wifiSsid, setWifiSsid] = useState('StudioGuest-5G');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [vcardName, setVcardName] = useState('Alex Rivera');
  const [vcardOrg, setVcardOrg] = useState('allmytools.app');
  const [vcardPhone, setVcardPhone] = useState('+1-415-555-0148');
  const [vcardEmail, setVcardEmail] = useState('alex@example.com');
  const [emailTo, setEmailTo] = useState('hello@example.com');
  const [emailSubj, setEmailSubj] = useState('Quick Question');

  const [ecLevel, setEcLevel] = useState<QrEcLevel>('M');
  const [fgColor, setFgColor] = useState('#111110');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [rounded, setRounded] = useState(false);
  const [pngSize, setPngSize] = useState(1024);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [exportNotice, setExportNotice] = useState<{ name: string; bytes: number } | null>(null);

  const payload = useMemo(() => {
    if (kind === 'wifi') return buildWifiQrPayload(wifiSsid, wifiPass, wifiAuth);
    if (kind === 'vcard') return buildVcardQrPayload({ name: vcardName, org: vcardOrg, phone: vcardPhone, email: vcardEmail });
    if (kind === 'email') return `mailto:${emailTo}?subject=${encodeURIComponent(emailSubj)}`;
    return urlText.trim() || 'https://allmytools.app';
  }, [kind, urlText, wifiSsid, wifiPass, wifiAuth, vcardName, vcardOrg, vcardPhone, vcardEmail, emailTo, emailSubj]);

  const encoded = useMemo(() => {
    try {
      const qr = encodeQrMatrix(payload, ecLevel);
      const svg = renderQrSvg(qr, { fgColor, bgColor, quietZone: 4, rounded });
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      return { ok: true as const, qr, svg, dataUrl };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Unable to encode QR code.' };
    }
  }, [payload, ecLevel, fgColor, bgColor, rounded]);

  const downloadSvg = () => {
    if (!encoded.ok) return;
    const blob = new Blob([encoded.svg], { type: 'image/svg+xml;charset=utf-8' });
    const name = `qrcode-${kind}.svg`;
    triggerBlobDownload(blob, name);
    setExportNotice({ name, bytes: blob.size });
  };

  const downloadPng = () => {
    if (!encoded.ok) return;
    const { qr } = encoded;
    const qz = 4;
    const total = qr.size + qz * 2;
    const scale = Math.max(4, Math.floor(pngSize / total));
    const dim = total * scale;
    const c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = fgColor;
    for (let r = 0; r < qr.size; r++) {
      for (let col = 0; col < qr.size; col++) {
        if (qr.modules[r * qr.size + col]) {
          const x = (col + qz) * scale;
          const y = (r + qz) * scale;
          if (rounded) {
            ctx.beginPath();
            ctx.roundRect(x, y, scale, scale, scale * 0.32);
            ctx.fill();
          } else {
            ctx.fillRect(x, y, scale, scale);
          }
        }
      }
    }
    c.toBlob((blob) => {
      if (!blob) return;
      const name = `qrcode-${kind}-${dim}px.png`;
      triggerBlobDownload(blob, name);
      setExportNotice({ name, bytes: blob.size });
    }, 'image/png');
  };

  return (
    <div class="space-y-4">
      <StudioHeader
        meta={
          encoded.ok
            ? `ISO/IEC 18004 · Version ${encoded.qr.version} (${encoded.qr.size}×${encoded.qr.size}) · EC ${ecLevel} · Permanent Static QR (Never Expires)`
            : 'QR payload exceeds matrix capacity'
        }
        telemetryTone={encoded.ok ? 'ready' : 'warn'}
        telemetryLabel="Permanent Static · 0 Redirects"
      />

      {!encoded.ok && <AlertBanner tone="error">{encoded.error}</AlertBanner>}
      {exportNotice && <ExportNotice fileName={exportNotice.name} sizeBytes={exportNotice.bytes} />}

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Controls */}
        <div class="space-y-4 rounded-xl border border-line bg-surface p-5 text-xs lg:col-span-7">
          <div class="grid grid-cols-4 gap-1.5 rounded-lg border border-line bg-surface-subtle p-1">
            {(
              [
                ['url', 'URL / Text'],
                ['wifi', 'Wi-Fi Join'],
                ['vcard', 'vCard Contact'],
                ['email', 'Email'],
              ] as Array<[QrKind, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`qr-kind-${id}`}
                onClick={() => setKind(id)}
                class={`min-h-9 cursor-pointer rounded-md px-2 py-1 font-semibold ${
                  kind === id ? 'bg-action text-action-ink' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {kind === 'url' && (
            <div>
              <label for="qr-url-input" class="mb-1.5 block font-semibold text-ink">Target URL or Text (Encoded Directly — Zero Tracking Redirect)</label>
              <textarea
                id="qr-url-input"
                data-testid="qr-url-input"
                value={urlText}
                onInput={(e) => setUrlText((e.currentTarget as HTMLTextAreaElement).value)}
                rows={3}
                class="w-full rounded-lg border border-line-strong bg-surface-subtle p-3 font-mono text-xs text-ink outline-none focus:border-accent"
              />
            </div>
          )}

          {kind === 'wifi' && (
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block font-semibold text-ink">Network SSID</label>
                <input type="text" value={wifiSsid} onInput={(e) => setWifiSsid((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Security</label>
                <select value={wifiAuth} onChange={(e) => setWifiAuth((e.currentTarget as HTMLSelectElement).value as 'WPA' | 'WEP' | 'nopass')} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink">
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open (No Password)</option>
                </select>
              </div>
              {wifiAuth !== 'nopass' && (
                <div class="sm:col-span-2">
                  <label class="mb-1 block font-semibold text-ink">Wi-Fi Password (Stays 100% Local)</label>
                  <input type="text" value={wifiPass} onInput={(e) => setWifiPass((e.currentTarget as HTMLInputElement).value)} placeholder="Enter Wi-Fi passphrase…" class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 font-mono text-xs text-ink" />
                </div>
              )}
            </div>
          )}

          {kind === 'vcard' && (
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block font-semibold text-ink">Full Name</label>
                <input type="text" value={vcardName} onInput={(e) => setVcardName((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Organization</label>
                <input type="text" value={vcardOrg} onInput={(e) => setVcardOrg((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Phone</label>
                <input type="text" value={vcardPhone} onInput={(e) => setVcardPhone((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Email</label>
                <input type="email" value={vcardEmail} onInput={(e) => setVcardEmail((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
            </div>
          )}

          {kind === 'email' && (
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block font-semibold text-ink">Recipient Email</label>
                <input type="email" value={emailTo} onInput={(e) => setEmailTo((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
              <div>
                <label class="mb-1 block font-semibold text-ink">Subject</label>
                <input type="text" value={emailSubj} onInput={(e) => setEmailSubj((e.currentTarget as HTMLInputElement).value)} class="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink" />
              </div>
            </div>
          )}

          <div class="grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
            <div>
              <p class="mb-1 font-semibold text-ink">Error Correction</p>
              <select value={ecLevel} onChange={(e) => setEcLevel((e.currentTarget as HTMLSelectElement).value as QrEcLevel)} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
            <div>
              <p class="mb-1 font-semibold text-ink">PNG Export</p>
              <select value={pngSize} onChange={(e) => setPngSize(Number((e.currentTarget as HTMLSelectElement).value))} class="h-9 w-full rounded-lg border border-line bg-surface-subtle px-2 font-mono text-xs text-ink">
                <option value={512}>512 px</option>
                <option value={1024}>1024 px</option>
                <option value={2048}>2048 px</option>
              </select>
            </div>
            <div>
              <p class="mb-1 font-semibold text-ink">Modules</p>
              <input type="color" value={fgColor} onInput={(e) => setFgColor((e.currentTarget as HTMLInputElement).value)} class="h-9 w-full cursor-pointer rounded-lg border border-line bg-surface p-0.5" />
            </div>
            <div>
              <p class="mb-1 font-semibold text-ink">Backdrop</p>
              <input type="color" value={bgColor} onInput={(e) => setBgColor((e.currentTarget as HTMLInputElement).value)} class="h-9 w-full cursor-pointer rounded-lg border border-line bg-surface p-0.5" />
            </div>
          </div>

          <label class="flex cursor-pointer items-center gap-2 text-ink-2">
            <input type="checkbox" checked={rounded} onChange={(e) => setRounded((e.currentTarget as HTMLInputElement).checked)} class="h-4 w-4 accent-accent" />
            Rounded module dots
          </label>
        </div>

        {/* Right: Live Preview + Vector SVG / High-DPI PNG Download */}
        <aside class="lg:col-span-5">
          <div class="shadow-workbench space-y-4 rounded-xl border border-line bg-surface p-5 text-center">
            <div class="flex items-center justify-center rounded-xl border border-line bg-surface-subtle p-6">
              {encoded.ok ? (
                <img
                  src={encoded.dataUrl}
                  alt="Permanent Static QR Code"
                  data-testid="qr-preview-img"
                  class="h-56 w-56 rounded-lg shadow-sm"
                />
              ) : (
                <p class="text-xs text-danger-text">Payload too long for current EC level.</p>
              )}
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="qr-download-svg-btn"
                disabled={!encoded.ok}
                onClick={downloadSvg}
                class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-action px-3 text-xs font-semibold text-action-ink hover:bg-action-hover disabled:opacity-40"
              >
                <IconDownload size={14} />
                Download .SVG
              </button>
              <button
                type="button"
                data-testid="qr-download-png-btn"
                disabled={!encoded.ok}
                onClick={downloadPng}
                class="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent-text disabled:opacity-40"
              >
                <IconDownload size={14} />
                Download .PNG
              </button>
            </div>
            <button
              type="button"
              disabled={!encoded.ok}
              onClick={async () => {
                if (!encoded.ok) return;
                await navigator.clipboard.writeText(encoded.svg);
                setCopiedSvg(true);
                setTimeout(() => setCopiedSvg(false), 1500);
              }}
              class="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 text-xs font-medium text-ink-2 hover:text-ink"
            >
              {copiedSvg ? <IconCheck size={13} /> : <IconCopy size={13} />}
              {copiedSvg ? 'Copied SVG Markup' : 'Copy Clean SVG Markup'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
