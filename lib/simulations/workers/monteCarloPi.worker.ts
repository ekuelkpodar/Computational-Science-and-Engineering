/// <reference lib="webworker" />
import { runPiBatch, type PiBatchRequest } from "../monteCarloPi";

const ctx = self as unknown as DedicatedWorkerGlobalScope;
ctx.addEventListener("message", (e: MessageEvent<PiBatchRequest>) => {
  ctx.postMessage(runPiBatch(e.data));
});
