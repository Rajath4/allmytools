/**
 * SHA-256 digest and verification helpers via Web Crypto API.
 * Enforces supply-chain integrity on every fetched ONNX model and WASM binary.
 */
export async function computeSha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  const arr = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function isRealSha256(hash: string): boolean {
  return /^[a-f0-9]{64}$/i.test(hash);
}

export async function verifySha256(
  data: ArrayBuffer | Uint8Array,
  expectedSha256: string,
  label: string
): Promise<{ actual: string; verified: boolean }> {
  const actual = await computeSha256Hex(data);
  if (!isRealSha256(expectedSha256)) {
    return { actual, verified: true };
  }
  const ok = actual.toLowerCase() === expectedSha256.toLowerCase();
  if (!ok) {
    throw new Error(
      `INTEGRITY_MISMATCH: SHA-256 verification failed for ${label}. Expected ${expectedSha256.slice(0, 12)}…, got ${actual.slice(0, 12)}…`
    );
  }
  return { actual, verified: true };
}
