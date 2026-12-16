/// <reference lib="webworker" />
import { runHeat2D, type Heat2DRequest } from "../heat";

const ctx = self as unknown as DedicatedWorkerGlobalScope;
ctx.addEventListener("message", (e: MessageEvent<Heat2DRequest & { id: number }>) => {
  const u = runHeat2D(e.data);
  ctx.postMessage({ id: e.data.id, u }, [u.buffer]);
});
