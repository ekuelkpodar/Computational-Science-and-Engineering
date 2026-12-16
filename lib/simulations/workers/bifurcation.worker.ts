/// <reference lib="webworker" />
import { bifurcationDiagram, type BifurcationRequest } from "../logistic";

const ctx = self as unknown as DedicatedWorkerGlobalScope;
ctx.addEventListener("message", (e: MessageEvent<BifurcationRequest>) => {
  const res = bifurcationDiagram(e.data);
  ctx.postMessage(res, [res.xs.buffer, res.lyapunov.buffer]);
});
