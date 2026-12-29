import { RUNTIME_CHECKSUMS } from '@allmytools/core-shell/client';
import { loadVerifiedBinary } from '@allmytools/storage-opfs';

export interface QpdfEncryptPermissions {
  allowPrint: boolean;
  allowCopy: boolean;
  allowModify: boolean;
  allowAnnotate: boolean;
}

export interface QpdfRuntimeHandle {
  exec(
    args: readonly string[],
    options: {
      files?: Array<{ name: string; data: Uint8Array | ArrayBuffer | Blob }>;
      outputs?: string[];
      timeoutMs?: number;
    }
  ): Promise<{ exitCode: number; stdout: string; stderr: string; files: Array<{ name: string; data: Uint8Array }> }>;
  dispose(): void;
}

let classicLoadPromise: Promise<void> | null = null;
let verifiedReady = false;

async function ensureQpdfRuntime(): Promise<QpdfRuntimeHandle> {
  // Node.js path (for Vitest unit tests & scripts)
  if (typeof window === 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
    const mod = await import('@wasm-zoo/qpdf');
    return (await mod.load()) as unknown as QpdfRuntimeHandle;
  }

  // Browser path: verify SHA-256 of self-hosted qpdf-core.wasm before execution!
  if (!verifiedReady) {
    const meta = RUNTIME_CHECKSUMS['qpdf-wasm'];
    if (meta) {
      await loadVerifiedBinary({
        id: 'qpdf-wasm',
        fileName: meta.name,
        url: meta.url,
        expectedSha256: meta.sha256,
        expectedSizeBytes: meta.sizeBytes,
      });
    }
    verifiedReady = true;
  }

  // Ensure browser-qpdf.js classic script is loaded cleanly on main thread (it spawns its own Web Worker!)
  const g = globalThis as unknown as {
    WasmZooQpdf?: {
      QpdfRunner: new (opts: Record<string, unknown>) => {
        load(): Promise<void>;
        exec(args: readonly string[], opts: Record<string, unknown>): Promise<{ exitCode: number; stdout: string; stderr: string; files: Array<{ name: string; data: ArrayBuffer | Uint8Array }> }>;
        dispose(): void;
      };
    };
  };

  if (typeof document !== 'undefined' && !g.WasmZooQpdf) {
    if (!classicLoadPromise) {
      classicLoadPromise = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = '/wasm/browser-qpdf.js';
        script.async = true;
        script.onload = () => (g.WasmZooQpdf ? resolve() : reject(new Error('browser-qpdf.js did not expose WasmZooQpdf')));
        script.onerror = () => reject(new Error('Failed to load /wasm/browser-qpdf.js'));
        document.head.appendChild(script);
      }).catch((err) => {
        classicLoadPromise = null;
        throw err;
      });
    }
    await classicLoadPromise;
  }

  const mod = await import('@wasm-zoo/qpdf/self-hosted');
  return (await mod.load({
    profile: 'browser-full',
    coreJsUrl: new URL('/wasm/qpdf-core.js', window.location.origin).href,
    wasmUrl: new URL('/wasm/qpdf-core.wasm', window.location.origin).href,
  })) as unknown as QpdfRuntimeHandle;
}

function getOutputBytes(files: Array<{ name: string; data: Uint8Array }>, name = '/output.pdf'): Uint8Array {
  const f = files.find((x) => x.name === name);
  if (!f || !f.data?.byteLength) {
    throw new Error('QPDF produced empty output.');
  }
  return new Uint8Array(f.data);
}

/**
 * Normalizes/repairs malformed XRef tables and optionally removes unreferenced objects.
 */
export async function qpdfRepair(inputBytes: Uint8Array): Promise<Uint8Array> {
  const rt = await ensureQpdfRuntime();
  try {
    const res = await rt.exec(['--stream-data=preserve', '/input.pdf', '/output.pdf'], {
      files: [{ name: '/input.pdf', data: inputBytes }],
      outputs: ['/output.pdf'],
    });
    return getOutputBytes(res.files);
  } finally {
    rt.dispose();
  }
}

/**
 * Runs spec-compliant QPDF stream/object-stream compression + Fast Web View linearization.
 */
export async function qpdfOptimizeAndLinearize(
  inputBytes: Uint8Array,
  opts: { linearize?: boolean } = {}
): Promise<Uint8Array> {
  const rt = await ensureQpdfRuntime();
  try {
    const args = [
      '--compress-streams=y',
      '--recompress-flate',
      '--compression-level=9',
      '--object-streams=generate',
      '--remove-unreferenced-resources=yes',
      ...(opts.linearize !== false ? ['--linearize'] : []),
      '/input.pdf',
      '/output.pdf',
    ];
    const res = await rt.exec(args, {
      files: [{ name: '/input.pdf', data: inputBytes }],
      outputs: ['/output.pdf'],
    });
    return getOutputBytes(res.files);
  } finally {
    rt.dispose();
  }
}

/**
 * Encrypts a PDF with true PDF 2.0 AES-256 (R=6) and granular permissions.
 */
export async function qpdfEncryptAes256(
  inputBytes: Uint8Array,
  opts: {
    userPassword: string;
    ownerPassword?: string;
    permissions?: Partial<QpdfEncryptPermissions>;
    linearize?: boolean;
  }
): Promise<Uint8Array> {
  const rt = await ensureQpdfRuntime();
  try {
    const perms = {
      allowPrint: true,
      allowCopy: false,
      allowModify: false,
      allowAnnotate: false,
      ...opts.permissions,
    };
    const owner = opts.ownerPassword?.trim() || `${opts.userPassword}-${crypto.randomUUID().slice(0, 8)}`;

    const args = [
      '--encrypt',
      opts.userPassword,
      owner,
      '256',
      `--print=${perms.allowPrint ? 'full' : 'none'}`,
      `--extract=${perms.allowCopy ? 'y' : 'n'}`,
      `--modify=${perms.allowModify ? 'all' : perms.allowAnnotate ? 'annotate' : 'none'}`,
      `--annotate=${perms.allowAnnotate ? 'y' : 'n'}`,
      '--',
      ...(opts.linearize !== false ? ['--linearize'] : []),
      '/input.pdf',
      '/output.pdf',
    ];

    const res = await rt.exec(args, {
      files: [{ name: '/input.pdf', data: inputBytes }],
      outputs: ['/output.pdf'],
    });
    return getOutputBytes(res.files);
  } finally {
    rt.dispose();
  }
}

/**
 * Decrypts a password-protected PDF locally in RAM and automatically repairs
 * malformed cross-reference tables.
 */
export async function qpdfDecrypt(inputBytes: Uint8Array, password: string): Promise<Uint8Array> {
  const rt = await ensureQpdfRuntime();
  try {
    const res = await rt.exec([`--password=${password}`, '--decrypt', '/input.pdf', '/output.pdf'], {
      files: [{ name: '/input.pdf', data: inputBytes }],
      outputs: ['/output.pdf'],
    });
    return getOutputBytes(res.files);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const stderr = (err as { stderr?: string }).stderr || '';
    if (/invalid password|incorrect password/i.test(`${msg} ${stderr}`)) {
      throw new Error('WRONG_PASSWORD: The password you entered is incorrect.');
    }
    throw err;
  } finally {
    rt.dispose();
  }
}

/** Returns true if a PDF requires a password to open or decrypt. */
export async function qpdfIsEncrypted(inputBytes: Uint8Array): Promise<boolean> {
  const info = await qpdfEncryptionInfo(inputBytes);
  return info.encrypted;
}

export interface QpdfEncryptionDetails {
  encrypted: boolean;
  needsUserPassword: boolean;
  cipher: string;
  permissions: {
    print: boolean;
    copy: boolean;
    modify: boolean;
    annotate: boolean;
  };
  raw: string;
}

/** Inspects PDF encryption status, cipher strength, and whether an empty user password can decrypt owner-only restrictions. */
export async function qpdfEncryptionInfo(inputBytes: Uint8Array): Promise<QpdfEncryptionDetails> {
  const rt = await ensureQpdfRuntime();
  try {
    const res = await rt.exec(['--show-encryption', '/input.pdf'], {
      files: [{ name: '/input.pdf', data: inputBytes }],
      outputs: [],
    });
    const combined = `${res.stdout}\n${res.stderr}`.trim();
    const notEncrypted = /File is not encrypted/i.test(combined);
    if (notEncrypted) {
      return {
        encrypted: false,
        needsUserPassword: false,
        cipher: 'None',
        permissions: { print: true, copy: true, modify: true, annotate: true },
        raw: combined,
      };
    }
    const needsUserPassword =
      res.exitCode !== 0 || /incorrect password|invalid password/i.test(combined);
    const rMatch = combined.match(/R\s*=\s*(\d+)/i);
    const vMatch = combined.match(/V\s*=\s*(\d+)/i);
    const cipher =
      rMatch?.[1] === '6'
        ? 'AES-256 (PDF 2.0 R=6)'
        : rMatch?.[1] === '5'
          ? 'AES-256 (R=5)'
          : vMatch?.[1] === '4'
            ? 'AES-128 (V=4)'
            : 'RC4 / Legacy';
    return {
      encrypted: true,
      needsUserPassword,
      cipher,
      permissions: {
        print: !/print\s*:\s*none|print high resolution:\s*not allowed|print low resolution:\s*not allowed/i.test(combined),
        copy: !/extract for any purpose:\s*not allowed|extract text:\s*not allowed|copy:\s*not allowed/i.test(combined),
        modify: !/modify anything:\s*not allowed|modify document:\s*not allowed|modify:\s*none/i.test(combined),
        annotate: !/modify annotations:\s*not allowed|annotate:\s*not allowed/i.test(combined),
      },
      raw: combined,
    };
  } catch (err) {
    const stderr = (err as { stderr?: string }).stderr || '';
    const msg = err instanceof Error ? err.message : String(err);
    const combined = `${msg}\n${stderr}`.trim();
    if (/invalid password|encrypted|password/i.test(combined)) {
      return {
        encrypted: true,
        needsUserPassword: true,
        cipher: 'Password-Protected (AES/RC4)',
        permissions: { print: false, copy: false, modify: false, annotate: false },
        raw: combined,
      };
    }
    return {
      encrypted: false,
      needsUserPassword: false,
      cipher: 'None',
      permissions: { print: true, copy: true, modify: true, annotate: true },
      raw: combined,
    };
  } finally {
    rt.dispose();
  }
}

/** Removes owner-only restrictions (print/copy/edit lock) when the PDF has an empty open password. */
export async function qpdfUnlockOwnerOnly(inputBytes: Uint8Array): Promise<Uint8Array> {
  return qpdfDecrypt(inputBytes, '');
}
