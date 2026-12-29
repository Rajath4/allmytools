/**
 * Typed Worker RPC with Transferable ArrayBuffer auto-extraction,
 * streaming progress updates, AbortSignal cancellation, structured error codes,
 * and automatic worker crash recovery.
 */
export type WorkerErrorCode =
  | 'PDF_ENCRYPTED'
  | 'WRONG_PASSWORD'
  | 'CORRUPT_PDF'
  | 'VECTOR_FLOOR_EXCEEDED'
  | 'SAFARI_16MP_SCALED'
  | 'INTEGRITY_MISMATCH'
  | 'DEVICE_LOST_FALLBACK'
  | 'CANCELLED'
  | 'WORKER_ERROR';

export interface WorkerProgressEvent {
  phase: string;
  percent: number;
  message: string;
  telemetry?: string;
}

export interface SerializedWorkerError {
  code: WorkerErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export class TypedWorkerError extends Error {
  readonly code: WorkerErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: WorkerErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'TypedWorkerError';
    this.code = code;
    this.details = details;
  }
}

interface RequestEnvelope {
  kind: 'rpc:req';
  id: number;
  method: string;
  payload: unknown;
}

interface ProgressEnvelope {
  kind: 'rpc:progress';
  id: number;
  progress: WorkerProgressEvent;
}

interface ResponseEnvelope {
  kind: 'rpc:res';
  id: number;
  ok: boolean;
  result?: unknown;
  error?: SerializedWorkerError;
}

type WorkerEnvelope = ProgressEnvelope | ResponseEnvelope;

export function collectTransferables(value: unknown, out = new Set<Transferable>()): Transferable[] {
  if (!value || typeof value !== 'object') return [...out];
  if (value instanceof ArrayBuffer) {
    out.add(value);
  } else if (ArrayBuffer.isView(value)) {
    // Only transfer standalone buffers (avoid detaching small views into shared pools)
    if (value.byteLength === value.buffer.byteLength && value.buffer instanceof ArrayBuffer) {
      out.add(value.buffer);
    }
  } else if (typeof ImageBitmap !== 'undefined' && value instanceof ImageBitmap) {
    out.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectTransferables(item, out);
  } else {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectTransferables(v, out);
    }
  }
  return [...out];
}

export interface RpcCallOptions {
  onProgress?: (ev: WorkerProgressEvent) => void;
  signal?: AbortSignal;
  transfer?: Transferable[];
}

export class WorkerRpcClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    {
      resolve: (v: unknown) => void;
      reject: (e: Error) => void;
      onProgress?: (ev: WorkerProgressEvent) => void;
    }
  >();

  constructor(private readonly factory: () => Worker) {}

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const w = this.factory();
    w.onmessage = (ev: MessageEvent<WorkerEnvelope>) => {
      const msg = ev.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.kind === 'rpc:progress') {
        this.pending.get(msg.id)?.onProgress?.(msg.progress);
        return;
      }
      if (msg.kind === 'rpc:res') {
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        if (msg.ok) entry.resolve(msg.result);
        else {
          const err = msg.error || { code: 'WORKER_ERROR', message: 'Unknown worker error' };
          entry.reject(new TypedWorkerError(err.code, err.message, err.details));
        }
      }
    };
    w.onerror = (ev) => {
      const err = new TypedWorkerError('WORKER_ERROR', ev.message || 'Worker crashed unexpectedly');
      for (const [, p] of this.pending) p.reject(err);
      this.pending.clear();
      this.worker?.terminate();
      this.worker = null;
    };
    this.worker = w;
    return w;
  }

  call<TResult = unknown, TPayload = unknown>(
    method: string,
    payload: TPayload,
    opts?: RpcCallOptions
  ): Promise<TResult> {
    const worker = this.ensureWorker();
    const id = this.nextId++;

    return new Promise<TResult>((resolve, reject) => {
      if (opts?.signal?.aborted) {
        reject(new TypedWorkerError('CANCELLED', 'Operation cancelled'));
        return;
      }

      const onAbort = () => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        this.terminate();
        reject(new TypedWorkerError('CANCELLED', 'Operation cancelled'));
      };
      opts?.signal?.addEventListener('abort', onAbort, { once: true });

      this.pending.set(id, {
        resolve: (v) => {
          opts?.signal?.removeEventListener('abort', onAbort);
          resolve(v as TResult);
        },
        reject: (e) => {
          opts?.signal?.removeEventListener('abort', onAbort);
          reject(e);
        },
        onProgress: opts?.onProgress,
      });

      const env: RequestEnvelope = { kind: 'rpc:req', id, method, payload };
      const transfers = opts?.transfer ?? collectTransferables(payload);
      worker.postMessage(env, transfers);
    });
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    const err = new TypedWorkerError('CANCELLED', 'Worker terminated');
    for (const [, p] of this.pending) p.reject(err);
    this.pending.clear();
  }
}

export type WorkerHandlerContext = {
  report: (progress: WorkerProgressEvent) => void;
};

export type WorkerHandlerMap = Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (payload: any, ctx: WorkerHandlerContext) => Promise<unknown> | unknown
>;

export function exposeWorkerHandlers(handlers: WorkerHandlerMap): void {
  const scope = self as unknown as DedicatedWorkerGlobalScope;
  scope.onmessage = async (ev: MessageEvent<RequestEnvelope>) => {
    const msg = ev.data;
    if (!msg || msg.kind !== 'rpc:req') return;

    const handler = handlers[msg.method];
    if (!handler) {
      const res: ResponseEnvelope = {
        kind: 'rpc:res',
        id: msg.id,
        ok: false,
        error: { code: 'WORKER_ERROR', message: `Unknown worker method: ${msg.method}` },
      };
      scope.postMessage(res);
      return;
    }

    try {
      const result = await handler(msg.payload, {
        report(progress) {
          const pEnv: ProgressEnvelope = { kind: 'rpc:progress', id: msg.id, progress };
          scope.postMessage(pEnv);
        },
      });
      const res: ResponseEnvelope = { kind: 'rpc:res', id: msg.id, ok: true, result };
      const transfers = collectTransferables(result);
      scope.postMessage(res, transfers);
    } catch (err) {
      let serialized: SerializedWorkerError;
      if (err instanceof TypedWorkerError) {
        serialized = { code: err.code, message: err.message, details: err.details };
      } else if (err instanceof Error) {
        const msgText = err.message || 'Worker error';
        let code: WorkerErrorCode = 'WORKER_ERROR';
        if (msgText.includes('PDF_ENCRYPTED') || /encrypted|password/i.test(msgText)) {
          code = /invalid password|incorrect password|wrong password/i.test(msgText)
            ? 'WRONG_PASSWORD'
            : 'PDF_ENCRYPTED';
        } else if (msgText.includes('INTEGRITY_MISMATCH')) {
          code = 'INTEGRITY_MISMATCH';
        }
        serialized = { code, message: msgText };
      } else {
        serialized = { code: 'WORKER_ERROR', message: String(err) };
      }
      const res: ResponseEnvelope = { kind: 'rpc:res', id: msg.id, ok: false, error: serialized };
      scope.postMessage(res);
    }
  };
}
