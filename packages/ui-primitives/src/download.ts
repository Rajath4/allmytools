/** Triggers a clean local Blob download without ever touching a network server. */
export function triggerBlobDownload(data: Blob | Uint8Array | ArrayBuffer, filename: string, mime = 'application/octet-stream'): void {
  const blob =
    data instanceof Blob
      ? data
      : new Blob([data instanceof Uint8Array ? (data as BlobPart) : new Uint8Array(data)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function stripExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx > 0 ? name.slice(0, idx) : name;
}

export function getEarlyDroppedFiles(): File[] {
  if (typeof window === 'undefined') return [];
  const win = window as unknown as { __AMT_EARLY__?: { files?: File[] } };
  const files = win.__AMT_EARLY__?.files || [];
  if (win.__AMT_EARLY__) win.__AMT_EARLY__.files = [];
  return files;
}
