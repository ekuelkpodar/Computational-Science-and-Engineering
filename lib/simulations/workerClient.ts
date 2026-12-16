/**
 * Minimal request/response wrapper around a dedicated Web Worker with a synchronous fallback.
 * The Worker itself must be constructed by the caller with a *literal*
 * `new Worker(new URL("…", import.meta.url), { type: "module" })` so the bundler can see it.
 */
export interface WorkerClient<Req, Res> {
  run(req: Req, transfer?: Transferable[]): Promise<Res>;
  dispose(): void;
  readonly usingWorker: boolean;
}

export function createWorkerClient<Req, Res>(factory: () => Worker, fallback: (req: Req) => Res): WorkerClient<Req, Res> {
  let worker: Worker | null = null;
  if (typeof Worker !== "undefined") {
    try {
      worker = factory();
    } catch {
      worker = null;
    }
  }
  let pending: { resolve: (r: Res) => void; reject: (e: unknown) => void } | null = null;
  if (worker) {
    worker.onmessage = (e: MessageEvent<Res>) => {
      const p = pending;
      pending = null;
      p?.resolve(e.data);
    };
    worker.onerror = (e) => {
      const p = pending;
      pending = null;
      p?.reject(e);
    };
  }
  return {
    get usingWorker() {
      return worker !== null;
    },
    run(req, transfer) {
      if (!worker) {
        return new Promise((resolve, reject) => {
          // Defer so the UI can paint a "computing…" state first.
          setTimeout(() => {
            try {
              resolve(fallback(req));
            } catch (err) {
              reject(err);
            }
          }, 0);
        });
      }
      if (pending) pending.reject(new Error("superseded"));
      return new Promise<Res>((resolve, reject) => {
        pending = { resolve, reject };
        worker!.postMessage(req, transfer ?? []);
      }).catch((err) => {
        // A worker failure (e.g. module workers unsupported) degrades to the main thread.
        if (err instanceof Error && err.message === "superseded") throw err;
        worker?.terminate();
        worker = null;
        return fallback(req);
      });
    },
    dispose() {
      worker?.terminate();
      worker = null;
      pending = null;
    },
  };
}
